#!/bin/bash
# Install the excel.fun -> books.profgarrett.com redirect.
#
# Run this ONCE, after the app is deployed and tested on books.profgarrett.com. Until
# then excel.fun keeps serving the old copy of the site (its ~/excel.fun/public and the
# same node process behind /api), so nothing breaks in between.
#
# It only copies dreamhost_config/nginx/excel.fun/settings.conf to
# ~/nginx/excel.fun/settings.conf. Like any nginx change on this VPS, it does nothing
# until you click "Reload HTTP" in the DreamHost panel; this script then waits for the
# redirect to show up and checks it.
#
# Usage:
#   ./deploy_redirect.sh

set -e

# SSH_HOST, SITE_URL, OLD_DOMAIN
source "$(dirname "$0")/deploy_config.sh"

LOCAL_CONF="dreamhost_config/nginx/$OLD_DOMAIN/settings.conf"

if [ ! -f "$LOCAL_CONF" ]; then
	echo "ERROR: $LOCAL_CONF not found. Run this from the repo root."
	exit 1
fi

# Refuse to redirect students to a site that isn't up. Same check deploy.sh ends with,
# but through the public address, so DNS, TLS and nginx are all covered.
if ! curl -sS -m 10 -f "$SITE_URL/api/health" > /dev/null; then
	echo "ERROR: $SITE_URL/api/health is not returning 200."
	echo "Deploy and test the site there before redirecting $OLD_DOMAIN to it."
	exit 1
fi

ssh $SSH_HOST "mkdir -p ~/nginx/$OLD_DOMAIN"
scp -C -q "$LOCAL_CONF" $SSH_HOST:~/nginx/$OLD_DOMAIN/settings.conf

echo ""
echo "Redirect config copied to ~/nginx/$OLD_DOMAIN/settings.conf. It is inert until"
echo "nginx is reloaded:"
echo "    https://panel.dreamhost.com/index.cgi?tree=server.dashboard"
echo "    -> 3-dot menu next to the VPS -> Reload HTTP"
echo ""
printf "Waiting up to 5 minutes for https://%s/ to redirect " "$OLD_DOMAIN"

TARGET="${SITE_URL}/"
DEADLINE=$(( $(date +%s) + 300 ))
LOCATION=""
while [ "$(date +%s)" -lt "$DEADLINE" ]; do
	LOCATION=$(curl -sS -m 10 -o /dev/null -w '%{redirect_url}' "https://$OLD_DOMAIN/" 2>/dev/null || true)
	if [ "$LOCATION" = "$TARGET" ]; then
		break
	fi
	printf "."
	sleep 10
done
echo ""

if [ "$LOCATION" != "$TARGET" ]; then
	echo "  WARNING: https://$OLD_DOMAIN/ still does not redirect to $TARGET after 5 minutes."
	echo "  Was Reload HTTP clicked? If it was, the panel may have rejected the config."
	exit 1
fi
echo "  OK: https://$OLD_DOMAIN/ -> $TARGET"

# A deep link keeps its path and query string.
DEEP="/pages/course_dv/sql02-selectfromorderby/index?check=1"
GOT=$(curl -sS -m 10 -o /dev/null -w '%{redirect_url}' "https://$OLD_DOMAIN$DEEP" || true)
if [ "$GOT" = "$SITE_URL$DEEP" ]; then
	echo "  OK: deep links keep their path and query string"
else
	echo "  WARNING: https://$OLD_DOMAIN$DEEP went to '$GOT', expected $SITE_URL$DEEP"
fi

# Plain http and www.
for u in "http://$OLD_DOMAIN/" "http://www.$OLD_DOMAIN/" "https://www.$OLD_DOMAIN/"; do
	code=$(curl -sS -m 10 -o /dev/null -w '%{http_code} %{redirect_url}' "$u" 2>/dev/null || echo "no response")
	echo "  $u -> $code"
done

# Let's Encrypt renewal path must NOT go to books.profgarrett.com, or the excel.fun
# certificate stops renewing and https://excel.fun breaks in ~90 days. Over plain http
# DreamHost's own HTTPS setting answers 301 to the same path on https://excel.fun;
# Let's Encrypt follows that, so it is fine. What matters is where it ends up.
ACME_PATH="/.well-known/acme-challenge/deploy-check"
ACME_HTTP=$(curl -sS -m 10 -o /dev/null -w '%{http_code} %{redirect_url}' "http://$OLD_DOMAIN$ACME_PATH" 2>/dev/null || echo "no response")
ACME_HTTPS=$(curl -sS -m 10 -o /dev/null -w '%{http_code} %{redirect_url}' "https://$OLD_DOMAIN$ACME_PATH" 2>/dev/null || echo "no response")
echo "  http  $ACME_PATH -> $ACME_HTTP"
echo "  https $ACME_PATH -> $ACME_HTTPS"

case "$ACME_HTTP $ACME_HTTPS" in
	*"${SITE_URL#https://}"*)
		echo "  WARNING: the Let's Encrypt path is redirected to ${SITE_URL#https://}."
		echo "  The excel.fun certificate will fail to renew. Check the .well-known exception in"
		echo "  dreamhost_config/nginx/$OLD_DOMAIN/settings.conf."
		;;
	*)
		if [ "${ACME_HTTPS%% *}" = "404" ]; then
			echo "  OK: the Let's Encrypt path stays on $OLD_DOMAIN, so certificate renewal still works"
		else
			echo "  WARNING: https $ACME_PATH returned '${ACME_HTTPS}', expected 404. Check it by hand."
		fi
		;;
esac
