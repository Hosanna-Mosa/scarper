from flask import Blueprint, request
from controllers.scraper_controller import JustDialController

scraper_bp = Blueprint('scraper', __name__)

@scraper_bp.route('/scrape', methods=['POST'])
def scrape():
    return JustDialController.start_scrape(request.json)

@scraper_bp.route('/status/<job_id>', methods=['GET'])
def status(job_id):
    return JustDialController.get_status(job_id)

@scraper_bp.route('/results/<job_id>', methods=['GET'])
def results(job_id):
    return JustDialController.get_results(job_id)

@scraper_bp.route('/export/<job_id>', methods=['GET'])
def export(job_id):
    return JustDialController.export_results(job_id)
