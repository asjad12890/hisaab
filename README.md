# Hisaab

A personal money tracker that runs in the browser and installs to your phone's home screen.

- Money in (where it came from) and money out (where it went), with any date
- Friends: money given or taken, paybacks recorded from each person's page, and a running total per person
- Trips: a group wallet you manage, or a simple date-range label for your own spending
- Timeline of every entry, filterable by type and month
- Stats: this month day by day, daily average, biggest months, lifetime averages

Each person creates a username and password on their device. Data is encrypted (AES-256) with that password and stays on the device; it locks when the app closes or after 5 minutes in the background. There is no password reset. Use **Settings → Save backup** now and then (the backup is encrypted too).

## Run it locally

```
python -m http.server 8000
```

Then open http://localhost:8000 on this computer.

To try it on your phone over the same Wi-Fi, run `python -m http.server 8000 --bind 0.0.0.0` and open `http://<your-PC's-IP>:8000` on the phone. Over a plain-http local address the phone can't use the password lock (browsers only allow encryption on https or localhost), so test on the phone after it's on GitHub Pages.

## Install on your phone

Once it's on GitHub Pages, open the link in Chrome (Android) or Safari (iPhone) → menu → **Add to Home Screen**.
