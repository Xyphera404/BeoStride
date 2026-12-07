#!/bin/sh
( while :; do sleep 43200; nginx -s reload >/dev/null 2>&1; done ) &
