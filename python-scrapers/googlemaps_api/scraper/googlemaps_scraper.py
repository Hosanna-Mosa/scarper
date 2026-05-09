from apify_client import ApifyClient
import os
import uuid
import pandas as pd
from datetime import datetime

class GoogleMapsScraper:
    def __init__(self, apify_token=None):
        # Use token from env or param
        self.token = apify_token or os.getenv('APIFY_API_TOKEN', "apify_api_3sOFYtiRtsFuo8CniAqYvM7tdD1UGH2sKmOK")
        self.client = ApifyClient(self.token)
        self.job_id = str(uuid.uuid4())
        self.status = "idle"
        self.progress = 0
        self._results_raw = []
        self.actor_id = "compass/crawler-google-places"
        self.probe_limit = 500

    def probe(self, business, city):
        self.status = "probing"
        search_term = f"{business} in {city}"
        
        probe_input = {
            "searchStringsArray": [search_term],
            "locationQuery": city,
            "maxCrawledPlacesPerSearch": self.probe_limit,
            "language": "en",
            "skipClosedPlaces": False,
            "scrapePlaceDetailPage": False,
            "maxReviews": 0,
            "maxImages": 0,
            "scrapeContacts": False,
        }
        
        run = self.client.actor(self.actor_id).call(run_input=probe_input)
        items = list(self.client.dataset(run["defaultDatasetId"]).iterate_items())
        total = len(items)
        
        self.status = "done"
        return total

    def scrape(self, business, city, max_places=100, website_filter='all'):
        self.status = "running"
        self.progress = 0
        
        search_term = f"{business} in {city}"
        actor_input = {
            "searchStringsArray": [search_term],
            "locationQuery": city,
            "maxCrawledPlacesPerSearch": max_places,
            "language": "en",
            "skipClosedPlaces": False,
            "scrapePlaceDetailPage": False,
            "maxReviews": 0,
            "maxImages": 0,
            "scrapeContacts": False,
        }
        
        try:
            run = self.client.actor(self.actor_id).call(run_input=actor_input)
            
            items = []
            for item in self.client.dataset(run["defaultDatasetId"]).iterate_items():
                website = item.get('website')
                
                # Apply Website Filter
                if website_filter == 'without' and website:
                    continue
                if website_filter == 'with' and not website:
                    continue
                
                items.append(item)
                
                # Update progress based on filtered count vs desired max_places
                if max_places > 0:
                    self.progress = min(99, int((len(items) / max_places) * 100))
                
                if len(items) >= max_places:
                    break
                
            self._results_raw = items
            self.status = "done"
            self.progress = 100
            return items
        except Exception as e:
            self.status = f"failed: {str(e)}"
            self.progress = 0
            return []

    def extract_fields(self, item: dict) -> dict:
        """Flatten and pick useful fields from a raw actor result (Matching googleMpasScraper.py)."""
        FIELDS = [
            "title", "categoryName", "address", "city", "postalCode", 
            "phoneUnformatted", "website", "totalScore", "reviewsCount", 
            "url", "permanentlyClosed", "temporarilyClosed", "location", "openingHours"
        ]
        row = {}
        for field in FIELDS:
            value = item.get(field)
            if field == "location" and isinstance(value, dict):
                row["latitude"] = value.get("lat")
                row["longitude"] = value.get("lng")
            elif field == "openingHours" and isinstance(value, list):
                row["openingHours"] = "; ".join(
                    f"{h.get('day', '')}: {h.get('hours', '')}" for h in value
                )
            else:
                row[field] = value
        return row

    @property
    def results(self):
        return [self.extract_fields(item) for item in self._results_raw]
