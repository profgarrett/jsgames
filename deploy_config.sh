#!/bin/bash
# Site settings shared by deploy.sh, rollback.sh and deploy_redirect.sh.
# Sourced, not run.
#
# The app moved from excel.fun to books.profgarrett.com in December 2026. Both names
# point at the same DreamHost VPS (67.205.40.182). excel.fun stays hosted, but only as
# a redirect: its nginx file is installed by ./deploy_redirect.sh, and deploy.sh never
# touches ~/nginx/excel.fun.
#
#   SSH_HOST    ssh target for every remote command.
#   SITE_DIR    the DreamHost site folder, relative to ~ on the server. In the DreamHost
#               panel, this site's web directory must be ~/$SITE_DIR/public.
#   SITE_URL    public address, used by the checks at the end of deploy.sh.
#   NGINX_SITE  dreamhost_config/nginx/$NGINX_SITE/settings.conf is uploaded to
#               ~/nginx/$NGINX_SITE/ on the server.
#
#   OLD_DOMAIN  the redirect-only domain handled by deploy_redirect.sh.

SSH_HOST="profgarrett@books.profgarrett.com"
SITE_DIR="books.profgarrett.com"
SITE_URL="https://books.profgarrett.com"
NGINX_SITE="books.profgarrett.com"

OLD_DOMAIN="excel.fun"
