# JS Games

This is a research project from Nathan Garrett. It provide a set of tutorials for Excel, as well a a simple markdown page hosting system.

## Installing

Install Node.js (22.12 or later) and MySQL. Everything else, including nodemon and tsx for `npm run startnode`, comes from `npm install`.

Load code and install 

```bash
git clone http://github.com/profgarrett/jsgames
npm install
```

Create a secret.js file in the root/src/server folder. Create a secret.distribution.js file in the root folder. It is used by the deploy script (which you'll need to adjust to your own deployment).

Use DEBUG to push l ocal bugs log.txt file.

The profgarrett role is a super administration by default.

```javascript
export const DEBUG = true;

export const ADMIN_USERNAME = 'profgarrett';
export const ADMIN_OVER_PASSWORD = '';
export const TEST_USERNAME = 'profgarrett+test@gmail.com';
export const TEST_PASSWORD = '';

export const USER_CREATION_SECRET = '';
export const JWT_AUTH_SECRET = '';
export const GOOGLE_CLIENT_ID ='';

export const MYSQL_USER = 'jsgamesuser';
export const MYSQL_PASSWORD = '';
export const MYSQL_HOST = 'localhost';
export const MYSQL_DATABASE = 'jsgames_dev';
export const MYSQL_DEBUG_QUERIES = false; // Set to true to log all MySQL queries for debugging purposes

export const EMAIL_ADDRESS = 'nathan@hostname.com';
export const EMAIL_PASSWORD = '';
export const EMAIL_HOST = 'mail.hostname.com';
export const EMAIL_REPLYTO = 'profgarrett@gmail.com';
export const EMAIL_PORT = 465;
```

Note that profgarrett is also hard-coded as an admin in the code. This is used for testing and development purposes. Please search+replace to update.

You also need to setup a secret.distribution.js file in the root folder. This is used by the deploy script (which you'll need to adjust to your own deployment). It should look like this:

```javascript
// ... same as above
const ADMIN_OVER_PASSWORD = ''; 

module.exports = {
    ADMIN_USERNAME,
    TEST_USERNAME,
    GOOGLE_CLIENT_ID,
    TEST_PASSWORD,
    USER_CREATION_SECRET,
    JWT_AUTH_SECRET,
    MYSQL_USER,
    MYSQL_PASSWORD,
    MYSQL_HOST,
    MYSQL_DATABASE,
    DEBUG,
    GOOGLEID,
    EMAIL_ADDRESS,
    EMAIL_PASSWORD,
    EMAIL_HOST,
    EMAIL_PORT,
    EMAIL_REPLYTO,
    ADMIN_OVER_PASSWORD
};

You can modify other settings in /configuration.js

Update the google Tag in /src/app/index.jsx to use your own Google Analytics ID.  You can also remove the Google Analytics code if you don't want to use it.


Develop locallly using the following commands (in 2 windows). 

```bash
npm run startnode
npm run startreact
```

Verify:

- Server (node) works: http://localhost:9000/api/version
- Server (db) works:  http://localhost:9000/api/health
- Client (react) works: http://localhost:8080

Tests:
- npm run test
- npm run loadtest


Next, run a build. This is required for any static files, even when in development mode. This will create a build folder in the root directory.  Note, you probably need to chmod +x deploy.sh to run the script. You'll to update the specifics of the deploy script to your own server.

```bash
./build.sh
```

## Database Setup

You'll need to setup the MySQL database (on your local test, and on the server).

In your browser, create the db
```
http://localhost:9000/api/sql
```

Anyone can run this the first time, while the database is empty. After that it
updates the schema and requires being logged in as the admin.

Setup the admin account. This uses the username and password in the secret.js file.  You can run the following command to create the admin user.  This is only needed once, and should be done after the database is created.
```bash 
npm run createadmin
```

To create an individual account, run the command below.  It prompts for a username, a password (hidden), a section join code, and a role (defaults to `student`).  If the username already exists, the password is updated and the user is added to the section.
```bash
npm run createuser
```


## Deploying

The react application is contained the build folder.  The backend is handled by the node application in the server/app.js file.  

Setup ssh to enable auto login to the server.


```bash
ssh-keygen -t rsa -b 4096 -C "your_email@example.com"
ssh-copy-id username@remote_host
```

I use a bash deploy script to handle setup on the server and copying files.  You can run the script with the following command.  Note, you probably need to chmod +x deploy.sh to run the script. You'll to update the specifics of the deploy script to your own server.

```bash
./deploy.sh
```


Log in  and install the node modules.  This is because the node modules are not included in the git repository.  You can do this by running the following command in the root directory after copying the package.json file to the server.

If doing an update, it's safest to delete the old and redo them all.
```bash
npm install
npm update
```


I find it easiest to create an alias to the build folder and the app.js file.
```
ln -s jsgames/build/public/ public
ln -s jsgames/build/server/app.js app.js
```

See more notes in Dreamhost below.

### Dreamhost

Depending on the server, you may need to take further actions.  If deploying to Dreamhost, then you may need to take some additional steps to configure node. See latest at https://help.dreamhost.com/hc/en-us/articles/217185397-Node-js-overview

Install NVM and Node: https://help.dreamhost.com/hc/en-us/articles/360029083351-Installing-a-custom-version-of-NVM-and-Node-js

Switch to correct version of NVM (note, all version numbers need to be incremented)

```bash
nvm install v24.22.1
nvm alias default v24.22.1
```

As of Fall 2026, Dreamhost has a new security policy that requires you to set the user.pax.flags attribute on the node, npm, and npx binaries.  You can do this by running the following command:

```bash
setfattr -n user.pax.flags -v "mr" $(which node npm npx)
```

After loading the files, be sure to npm install to get all local packages. Check node by running *which node*.

Install pm2 (https://pm2.keymetrics.io/docs/usage/quick-start/)

```bash
npm install pm2@latest -g
```

Add the app file to auto-run. See deploy script for setting up pm2.

Node listens on **port 9000** (override with the `PORT` env var). Do not change this to 80 --
DreamHost's proxy only forwards to ports 8000-65535, so binding 80 means the proxy can never
reach the daemon. The proxy is added by the deploy script, which loads nginx setting.

The proxy handles only `/api`. Everything else -- `index.html`, the webpack
bundle, and `/static` -- is served directly out of `public/` (symlinked to
`jsgames/build/public`).

Verify which mode you are in:

```bash
# Reaches Node, and confirms the proxy preserves the /api prefix
curl https://hostname.com/api/version

# Should be 404, never 200 HTML
curl -I https://hostname.com/api/does-not-exist
curl -I https://hostname.com/static/does-not-exist.png
```

### Cron

DreamHost's Managed VPS has no root and no systemd, so `pm2 startup` can't be used. Instead, a cron job checks whether pm2 is running and restores it from `~/.pm2/dump.pm2` if not. See dreamhost_config/cron/pm2-check.sh. deploy.sh copies it to `~/pm2-check.sh`, creates `~/cronlogs`, and warns at the end of every deploy if the watchdog or crontab isn't set up correctly.

If any cron jobs for this user exist in the DreamHost panel, delete them there **first**. Any panel change rewrites the whole crontab and erases lines added with `crontab -e`.

crontab -e

Add these lines. The first runs the check at reboot, and the second runs it every 5 minutes.
```
@reboot     /home/profgarrett/pm2-check.sh --boot >> /home/profgarrett/cronlogs/pm2.log 2>&1
*/5 * * * * /home/profgarrett/pm2-check.sh        >> /home/profgarrett/cronlogs/pm2.log 2>&1
```

Do not log to `~/logs`. DreamHost owns that folder, and this user can't create files in it. When cron can't open the log, it skips the command entirely and leaves no trace. This is why pm2 didn't come back after the Oct 2026 reboot.

To test without downtime, wait 5 minutes and check that `~/cronlogs/pm2.log` exists. It stays empty while everything is healthy. To test fully, run `pm2 kill` at a quiet time. The site should be back within 5 minutes, and the log should show `running pm2 resurrect`.

After upgrading node with nvm: reinstall pm2 under the new version (`npm install pm2@latest -g`), set the pax flags, update `NODE_BIN` in pm2-check.sh, and deploy. The deploy's watchdog check warns if `NODE_BIN` doesn't match the node your shell uses.


## Updating sql.js

sql.js runs every SQL exercise, and only on the server (`src/shared/queryFactory.ts`). The browser never loads it. A new sql.js brings a new SQLite, which can change results, row order, number formatting or error messages without anything crashing, so upgrades are deliberate:

- `package.json` pins it exactly (`"sql.js": "1.17.0"`, no `^`), so `npm update` never moves it.
- `test/sqljs.test.cjs` runs every SQL question in `src/server/kcs/kc_sql_*.ts` and compares the results to `test/fixtures/sqljs_solutions.json`. It also checks STRICT tables and the error text students see.
- `/api/version` reports `sqljs_version`, the version actually loaded, and `deploy.sh` prints it after every deploy.

To upgrade:

1. `npm install sql.js@<new version> --save-exact`
2. `npm test -- --test-name-pattern="sql.js"`
    - Passes: nothing a student sees has changed.
    - Fails on "gives different results": look at the diff. If the new output is right, run `UPDATE_SQLJS_SNAPSHOT=1 npm test -- --test-name-pattern="sql.js"` and check `git diff test/fixtures/sqljs_solutions.json` before committing.
    - Fails on an error-text test: the message students see changed. Check that it still makes sense, then update the test.
3. Run the full `npm test`, then try one SQL tutorial on localhost.
4. Commit `package.json`, `package-lock.json` and the snapshot together, then `./build.sh && ./deploy.sh`. The changed lockfile makes the server run `npm ci`. Check that the version line in the deploy output shows the new `sqljs_version`.
5. To go back, `./rollback.sh <previous release>`. Each release keeps its own node_modules, so that includes the old sql.js.

If a new question is added to `src/server/kcs/`, the test reports it as new. Refresh the snapshot the same way.

## Test Plan

Authorization
	New user (regular and joined to a class)
	Forgot password
	Reset password
	Logout
	Ensure that only current user has access to its own page (and no others)
	Ensure that logged in status is required for any subfolder access
	Test email for new users and password reset
Website introduction
	Run through all pages as normal user (not admin)
	Each tutorial

## Load Test

Load test uses the user profgarrett+test@gmail.com (or whatever you defined in secret.js).  You can run the load test against localhost or a remote server.  The load test will create and delete pages automatically.  You can also run the load test with multiple concurrent users.

```
# 1 sequential run against localhost
TEST_PASSWORD=... npm run loadtest

# 10 concurrent virtual users for 30 seconds against a chosen host
TEST_PASSWORD=... npm run loadtest -- --url https://hostname.com --concurrency 10 --duration 30

# Include the SPA shell and its static assets, not just the API
TEST_PASSWORD=... npm run loadtest -- --url https://hostname.com --concurrency 10 --duration 30 --assets
```

Env: `BASE_URL` (default http://localhost:8080), `TEST_USER`
(default profgarrett+test@gmail.com), `TEST_PASSWORD` (required).
Flags: `--concurrency N`, `--iterations N`, `--duration S`, `--url URL`,
`--assets`, `--no-clean`, `--verbose`, `--help`.

`--assets` loads `/` once per lesson and then every same-origin script,
stylesheet and icon it references -- including `sql-wasm.wasm`, which
`sql-wasm.js` pulls at runtime and which is the largest single download a
student makes. Asset URLs are parsed out of the shell rather than hard-coded,
so the test follows whatever hash webpack stamped on the current bundle.
Cross-origin URLs (the jsdelivr Bootstrap CSS, Google's `gsi/client`) are
skipped: we are measuring this server. Without `--assets` the run is API-only
and says nothing about static serving through DreamHost's proxy.

Results are reported per endpoint, not as one aggregate, because
`new_level_by_code` (run the Gen, INSERT a row) and `POST /level/:id` (SELECT,
evaluate the formula test rows, append a page, UPDATE) cost very different
amounts. Successful and failed requests are kept in separate latency
distributions -- a fast 500 must not be allowed to pull the success p50 down.
`submit_page` is also broken out by step number, since the client reposts the
whole level and the payload grows by one page each time.

The runner clears test pages automatically when finished (unless `--no-clean`).
To remove them manually, hit the api endpoint:
http://localhost:8080/api/levels/clear_all_profgarrett_test_pages
https://hostname.com/api/levels/clear_all_profgarrett_test_pages
You must be logged in as profgarrett+test@gmail.com to run this.


## Author

Nathan Garrett, profgarrett@gmail.com

Thanks to EW for use of the formula parser.
```
	E. W. Bachtal, Inc.
	http://ewbi.blogs.com/develops/2004/12/excel_formula_p.html
```

Thanks for Font Awesome for free Glyphs
https://fontawesome.com/start

Thanks for Visualization Literacy 101
	Source: http://peopleviz.gforge.inria.fr/trunk/vLiteracy/home/tests/bc/


Other credits found in NPM packages.
## Study system (self-study dashboard and reviews)

Logged-in students get a self-study dashboard at the top of the home page. Each course chapter offers two optional levels (definitions from its bold-bullet key terms, then its multiple-choice Practice Questions), a daily review, and two weekly term reviews (old term review and new term refreshing) on a 1/3/7/14/30-day schedule. Nothing is locked, graded or due: scores are for self-evaluation, and grades stay in the LMS.

- Chapters, modules and weeks come from each course hub (`static/pages/<course>/index.md`). Week dates there are informational; they only mark the current week.
- Every practice question needs a stable code at the end of its line, e.g. `1. What is a botnet? {ais09-fraud-techniques-q002}`. Students never see it. After adding questions, run `npm run stamp-question-codes` (it also stamps `index.ipynb` for notebook pages). `./build.sh` stops if any question is missing a code (`npm run check-question-codes`).
- Code: `src/shared/courseContent.ts` (parsers), `src/shared/studySchedule.ts` (schedule rules), `src/shared/studyPlan.ts` (sessions and dashboard), `src/server/app_study.ts` (API), `src/app/study/` (screens). Tables are created by `sql/sql29.js`.
- Admin page `/admin/study`: items per chapter, which course each section uses, and a one-time import of old practice quiz answers (quizviews) into the answer log.
- Instructors: `/study/class` shows class progress, weekly review activity and the most-missed items.
