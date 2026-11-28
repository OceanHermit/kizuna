#!/bin/sh
# Cloudflare Pages のビルド：公開するファイルだけを dist/ に集める。
# HTML は build.py で書き出し済みのものをそのまま使う（ここでは作り直さない）。
# 中の人向けのファイル（データの原本・手順書・スクリプト）は公開しない。
# 新しいページのフォルダは自動で含まれるので、ページを増やしてもここは直さなくてよい。
set -eu
rm -rf dist
mkdir dist
tar -cf - \
  --exclude=./dist --exclude=./.git --exclude=./.github --exclude=./functions \
  --exclude=./data --exclude=./docs --exclude=./tools \
  --exclude=./build.py --exclude=./CLAUDE.md --exclude=./README.md \
  --exclude=./.gitignore --exclude=./.nojekyll --exclude='*.md' \
  --exclude='__pycache__' --exclude='*.pyc' \
  . | tar -xf - -C dist
echo "dist/ に $(find dist -type f | wc -l) ファイルを集めました"
