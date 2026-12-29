#!/bin/sh
# Copy the system font rules without the Inter-first rule, for fonts.conf.
rm -rf /tmp/exp23-confd && mkdir -p /tmp/exp23-confd
for f in /etc/fonts/conf.d/*.conf; do case "$f" in *56-prefer-inter*) ;; *) cp "$f" /tmp/exp23-confd/ ;; esac; done
