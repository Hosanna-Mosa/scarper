from flask import Flask
from flask_cors import CORS
from routes.scraper_routes import scraper_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(scraper_bp, url_prefix='/api/justdial')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8001, debug=False)