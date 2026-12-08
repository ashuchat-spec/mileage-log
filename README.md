# Mileage Log

A private mileage logbook for iPhone, built as a web app you add to your Home Screen.

- **No server, no account, no ads, no analytics.** Trips, voice notes and places are stored only on the phone (IndexedDB). This repository holds the app's code only.
- **Trip capture:** [Overland GPS Tracker](https://apps.apple.com/us/app/overland-gps-tracker/id1292426766) logs location in the background to daily GeoJSON files in iCloud Drive. The app finds the drives in those logs (car speed, split at stops of 5+ minutes) and ignores walking, cycling and time parked.
- **Weekly review:** import the trip files, tap **B** (business) or **P** (personal), add a purpose or a voice note.
- **Reports:** business km, business-use %, odometer readings, CSV export and a printable logbook set up for CRA record-keeping.

Optional network calls (each can be switched off in the app's Setup tab): OpenStreetMap Nominatim for address and business names, and OSRM for road distance on trips without a GPS track. Only coordinates are sent.

Hosted with GitHub Pages. To update, replace the files and bump `CACHE` in `sw.js`.
