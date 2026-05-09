from flask import Flask
from flask_cors import CORS
from routes.scraper_routes import scraper_bp
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

app.register_blueprint(scraper_bp, url_prefix='/api/googlemaps')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8002, debug=True)
