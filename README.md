# Hostel Sports Week Registration

Single-page, mobile-first registration form to replace Google Forms.

## Tech
- HTML5
- External CSS (styles.css)
- Vanilla JavaScript (script.js)

## Run
Just open index.html in your browser:

- Windows: double-click `index.html` in File Explorer
- Or from PowerShell:

```powershell
Start-Process "f:\hostel_stuff\sports\index.html"
```

## Notes
- Multiple sports can be selected; at least one is required.
- Captain application is offered only for Indoor Cricket, Box Cricket, and Volleyball.
- Fees per sport: Regular ₹15; Captain ₹25.
- Total updates live with a clear per-sport breakdown.
- Submit is disabled until all fields are valid and required role selections are made.

## Google Sheets Integration
This page can submit to a Google Sheet via Apps Script. Steps:

1) Create a Google Sheet
- Add a sheet named `Responses`
- First row (headers): `Timestamp, Full Name, Room Number, Mobile Number, Sports JSON, Total`

2) Create Apps Script Web App
- In the Sheet, open Extensions → Apps Script
- Paste this script (update `SPREADSHEET_ID` with your Sheet ID):

```javascript
const SPREADSHEET_ID = 'YOUR_SHEET_ID_HERE';

function doPost(e) {
	try {
		const data = JSON.parse(e.postData.contents);
		const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
		const sh = ss.getSheetByName('Responses');
		sh.appendRow([
			new Date(),
			data.fullName,
			data.roomNumber,
			data.mobileNumber,
			JSON.stringify(data.sports),
			data.total
		]);
		return ContentService
			.createTextOutput(JSON.stringify({ ok: true }))
			.setMimeType(ContentService.MimeType.JSON);
	} catch (err) {
		return ContentService
			.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
			.setMimeType(ContentService.MimeType.JSON);
	}
}
```

- Deploy: Deploy → New deployment → Type: Web app
- Who has access: `Anyone`
- Copy the Web app URL

3) Configure the frontend
- Open `script.js`
- Set `SUBMIT_ENDPOINT` to your Web app URL:

```js
const SUBMIT_ENDPOINT = "https://script.google.com/macros/s/AKfycb.../exec";
```

4) Test
- Open `index.html`, fill the form, and submit
- Check the `Responses` sheet for new rows

If the endpoint isn’t set, submissions will still show the success screen locally but won’t be stored.

## Hosting Options
Pick one of these to get a public URL:

### GitHub Pages (recommended)
1) Create a new GitHub repository (public)
2) Push the folder contents

```powershell
cd f:\hostel_stuff\sports
git init
git add .
git commit -m "Sports Week registration"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

3) Enable Pages: Settings → Pages → Source: `Deploy from a branch`, Branch: `main` / `/root`
4) Your site will be at `https://<your-user>.github.io/<your-repo>/`

Notes:
- Use relative paths (already done) so it works under the repo subpath.
- Set `SUBMIT_ENDPOINT` in `script.js` to your Apps Script Web App URL.

### Netlify (drag & drop)
1) Go to https://app.netlify.com/drop
2) Drag the `sports` folder to upload
3) Get your site URL and set `SUBMIT_ENDPOINT` in `script.js`

### Cloudflare Pages
1) Create a new project from your GitHub repo
2) Framework preset: None (static)
3) Build command: none, Output directory: `/`

### Local Test Server (optional)
You can serve locally for quick testing:

```powershell
cd f:\hostel_stuff\sports
python -m http.server 5500
# Then open http://localhost:5500/
```

## Troubleshooting
- If submissions don’t appear in Sheets, confirm the Web App is deployed with access `Anyone` and the `SPREADSHEET_ID` is correct.
- If the overlay shows but no network call is made, check you set `SUBMIT_ENDPOINT` in `script.js`.
- If you get CORS errors, redeploy the Web App and ensure `ContentService` returns JSON (as in examples).

### Apps Script: Write Each Sport As Separate Columns
If you prefer analysis-friendly columns per sport (instead of only a JSON blob), use this script. It writes one column per sport with the value `Captain`, `Regular`, or blank if not selected. It also writes the JSON and total.

Update your `Responses` sheet headers to include these, in order:

- `Timestamp, Full Name, Room Number, Mobile Number, Total, Sports JSON, Indoor Cricket, Box Cricket, Volleyball, Table Tennis (Doubles), Badminton (Doubles), Carrom (Doubles), BGMI (Duo), Free Fire (Duo), Valorant, Table Tennis (Singles), Badminton (Singles), Carrom (Singles), Chess, Mini Militia`

Apps Script code:

```javascript
const SPREADSHEET_ID = 'YOUR_SHEET_ID_HERE';
const SPORT_COLUMNS = [
	'Indoor Cricket',
	'Box Cricket',
	'Volleyball',
	'Table Tennis (Doubles)',
	'Badminton (Doubles)',
	'Carrom (Doubles)',
	'BGMI (Duo)',
	'Free Fire (Duo)',
	'Valorant',
	'Table Tennis (Singles)',
	'Badminton (Singles)',
	'Carrom (Singles)',
	'Chess',
	'Mini Militia'
];

function doPost(e) {
	try {
		const data = JSON.parse(e.postData.contents);
		const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
		const sh = ss.getSheetByName('Responses');

		// Map sports array to a lookup by name → role
		const sportMap = {};
		if (Array.isArray(data.sports)) {
			data.sports.forEach(s => { sportMap[s.name] = s.role; });
		}

		// Build per-sport columns (Captain/Regular or blank)
		const perSportValues = SPORT_COLUMNS.map(name => {
			const role = sportMap[name];
			if (!role) return '';
			// normalize to readable case
			return role === 'captain' ? 'Captain' : 'Regular';
		});

		const row = [
			new Date(),
			data.fullName || '',
			data.roomNumber || '',
			data.mobileNumber || '',
			data.total || '',
			JSON.stringify(data.sports || []),
			...perSportValues
		];

		sh.appendRow(row);
		return ContentService
			.createTextOutput(JSON.stringify({ ok: true }))
			.setMimeType(ContentService.MimeType.JSON);
	} catch (err) {
		return ContentService
			.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
			.setMimeType(ContentService.MimeType.JSON);
	}
}
```

Notes:
- Column names must match the frontend sport names exactly.
- You can add filters/pivots directly on these columns (e.g., count captains for Volleyball).
