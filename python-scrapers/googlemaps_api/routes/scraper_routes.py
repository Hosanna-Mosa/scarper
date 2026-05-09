from flask import Blueprint, request
from controllers.scraper_controller import GoogleMapsController

scraper_bp = Blueprint('scraper', __name__)

@scraper_bp.route('/probe', methods=['POST'])
def probe():
    return GoogleMapsController.probe(request.json)

@scraper_bp.route('/scrape', methods=['POST'])
def scrape():
    return GoogleMapsController.start_scrape(request.json)

@scraper_bp.route('/status/<job_id>', methods=['GET'])
def status(job_id):
    return GoogleMapsController.get_status(job_id)

@scraper_bp.route('/results/<job_id>', methods=['GET'])
def results(job_id):
    return GoogleMapsController.get_results(job_id)

@scraper_bp.route('/export/<job_id>', methods=['GET'])
def export(job_id):
    return GoogleMapsController.export_results(job_id)
