import asyncio
from scraper.justdial_scraper import JustDialScraper

async def test():
    scraper = JustDialScraper("Eluru", ["https://www.justdial.com/Eluru/Salons/nct-10418299"])
    print("Starting scraper...")
    await scraper.run()
    print(f"Status: {scraper.status}")
    if scraper.status == "error":
        print("Check terminal for error output.")

if __name__ == "__main__":
    asyncio.run(test())
