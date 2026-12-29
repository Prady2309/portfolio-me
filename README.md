# Pradeep Rajeshkumar: portfolio

A static, typography-led site (a sky with a sun/moon, an embedded three.js solar-tracker model, an aircraft line-up) with every piece of text
editable from a Django admin. No build step.

## How it fits together

- `index.html`, `css/`, `js/`, `vendor/`: the public site. It reads `content.json` and renders everything from it.
- `content.json`: the content. **Generated** by the admin on every save, so don't hand-edit it.
- `backend/`: Django + DRF admin (local or private use only). Saving anything in the admin rewrites `content.json`.
  `/api/content/` returns the same JSON.

## Run it

```bash
cd backend
python3 -m pip install -r requirements.txt
python3 manage.py migrate
python3 manage.py import_content        # first time only: loads the current content.json into the DB
python3 manage.py createsuperuser       # you choose the admin username and password
python3 manage.py runserver
```

- Site: http://localhost:8000/
- Admin: http://localhost:8000/admin/ (Site settings, Sections, Projects, Aircraft fleet, Timeline, Skills, etc.)

In the admin you can reorder or hide sections, edit the text and links, change the accent colours, add projects
(with case studies) and edit the aircraft specs. Changes show on refresh.

## Deploy

Publish only the static files (`index.html`, `content.json`, `css/`, `js/`, `vendor/`). **Never** upload `backend/`
(it holds the database and secret key). To update the live site: edit in the admin, then redeploy `content.json`.

## Private code

Keep private repos outside this folder (e.g. `~/Documents/Projects (Personal)/private-code/`). Case studies describe
design only: no code, file names, secrets or client data.

URL debug options: `?theme=day|night`, `?only=<section id>&p=<n>` (render one section at a camera position).

