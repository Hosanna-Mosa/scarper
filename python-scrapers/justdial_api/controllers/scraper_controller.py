import threading
import uuid
import requests
import asyncio
import io
import pandas as pd
from flask import jsonify, send_file
from scraper.justdial_scraper import JustDialScraper

# In-memory job store
jobs = {}

class JustDialController:
    @staticmethod
    def start_scrape(data):
        city       = data.get('city')
        categories = data.get('categories', [])
        headless   = data.get('headless', False)

        if not city or not categories:
            return jsonify({"error": "City and at least one category are required"}), 400

        urls = []
        for cat in categories:
            formatted_city = city.strip().title().replace(" ", "-")
            formatted_cat  = cat.strip().title().replace(" ", "-")
            url = f"https://www.justdial.com/{formatted_city}/{formatted_cat}/nct-10418299"
            urls.append(url)

        job_id  = str(uuid.uuid4())
        scraper = JustDialScraper(city, urls, headless)
        scraper.job_id = job_id
        jobs[job_id]   = scraper

        def run_scraper():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                loop.run_until_complete(scraper.run())

                if scraper.status == "done":
                    try:
                        webhook_url = "http://localhost:5000/api/scraper/webhook/justdial"
                        requests.post(webhook_url, json={
                            "jobId":  job_id,
                            "data":   scraper.results,
                            "status": "completed"
                        }, timeout=60)
                        print(f"✅ Results pushed for job {job_id}")
                    except Exception as e:
                        print(f"❌ Webhook push failed: {e}")
            except Exception as e:
                print(f"❌ Scraper error: {e}")
                scraper.status = "failed"
            finally:
                loop.close()

        thread = threading.Thread(target=run_scraper, daemon=True)
        thread.start()

        return jsonify({"job_id": job_id, "status": "started"}), 202

    @staticmethod
    def get_status(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404

        return jsonify({
            "status":   scraper.status,
            "progress": scraper.progress,
            "count":    len(scraper.results)
        })

    @staticmethod
    def get_results(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404

        return jsonify({
            "data":  scraper.results,
            "count": len(scraper.results)
        })

    @staticmethod
    def export_results(job_id):
        scraper = jobs.get(job_id)
        if not scraper:
            return jsonify({"error": "Job not found"}), 404

        df     = pd.DataFrame(scraper.results)
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)

        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f"justdial_leads_{job_id}.csv"
        )