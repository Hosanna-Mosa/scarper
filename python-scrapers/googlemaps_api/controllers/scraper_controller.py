import threading
import uuid
from flask import jsonify, send_file
import pandas as pd
import io
from scraper.googlemaps_scraper import GoogleMapsScraper

jobs = {}

class GoogleMapsController:
    @staticmethod
    def probe(data):
        business = data.get('business')
        city = data.get('city')
        
        scraper = GoogleMapsScraper()
        total = scraper.probe(business, city)
        
        return jsonify({
            "job_id": scraper.job_id,
            "total_found": total,
            "status": "done"
        })

    @staticmethod
    def start_scrape(data):
        business = data.get('business')
        city = data.get('city')
        max_places = data.get('max_places', 100)
        apify_token = data.get('apify_token')
        website_filter = data.get('website_filter', 'all')
        
        job_id = str(uuid.uuid4())
        scraper = GoogleMapsScraper(apify_token)
        scraper.job_id = job_id
        jobs[job_id] = scraper

        def run_task():
            try:
                import requests
                scraper.scrape(business, city, max_places, website_filter)
                
                # Push results to Node.js backend automatically when done
                if scraper.status == "done":
                    webhook_url = "http://localhost:5000/api/scraper/webhook/googlemaps"
                    requests.post(webhook_url, json={
                        "jobId": job_id,
                        "data": scraper.results,
                        "status": "completed"
                    }, timeout=60)
                    print(f"✅ Results pushed to backend for job {job_id}")
            except Exception as e:
                print(f"❌ Webhook push failed: {str(e)}")

        thread = threading.Thread(target=run_task)
        thread.start()

        return jsonify({"job_id": job_id, "status": "started"}), 202

    @staticmethod
    def get_status(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404
        return jsonify({"status": scraper.status, "progress": scraper.progress})

    @staticmethod
    def get_results(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404
        return jsonify({"data": scraper.results, "count": len(scraper.results)})

    @staticmethod
    def export_results(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404
        
        df = pd.DataFrame(scraper.results)
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f"googlemaps_results_{job_id}.csv"
        )
