#!/usr/bin/env bash
# ===========================================================================
# PRODIGY_FS_01 — Unstoppable GitHub initialization runner
# ---------------------------------------------------------------------------
# Creates a PUBLIC GitHub repo named exactly "PRODIGY_FS_01", initializes git
# locally, makes the first commit, and pushes to the "main" branch.
#
# Works two ways:
#   1) GitHub CLI  : if `gh` is installed and authenticated.
#   2) curl + PAT  : set GITHUB_USERNAME and GITHUB_TOKEN (PAT with 'repo' scope).
#
# Run it from inside the PRODIGY_FS_01 folder, OR from its parent directory.
# ===========================================================================
set -euo pipefail

REPO_NAME="PRODIGY_FS_01"

# --- Locate the project root (the folder that contains backend/ and frontend/).
if [[ -d "backend" && -d "frontend" ]]; then
  PROJECT_DIR="$(pwd)"
elif [[ -d "${REPO_NAME}/backend" && -d "${REPO_NAME}/frontend" ]]; then
  PROJECT_DIR="$(pwd)/${REPO_NAME}"
else
  echo "ERROR: Could not find the ${REPO_NAME} project (expected backend/ and frontend/ folders)."
  echo "Run this script from inside ${REPO_NAME}/ or from its parent directory."
  exit 1
fi

cd "$PROJECT_DIR"
echo "Project directory: $PROJECT_DIR"

# --- Initialize git locally (idempotent).
if [[ ! -d ".git" ]]; then
  git init
fi
git add -A
git commit -m "Initial commit: PRODIGY_FS_01 full-stack auth system" || echo "Nothing to commit (already committed)."
git branch -M main

# ---------------------------------------------------------------------------
# Path 1: GitHub CLI
# ---------------------------------------------------------------------------
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  echo "Using GitHub CLI (gh) to create the repository..."
  if gh repo view "${REPO_NAME}" >/dev/null 2>&1; then
    echo "Repo ${REPO_NAME} already exists on your account; adding it as remote."
    OWNER="$(gh api user --jq .login)"
    git remote remove origin 2>/dev/null || true
    git remote add origin "https://github.com/${OWNER}/${REPO_NAME}.git"
    git push -u origin main
  else
    gh repo create "${REPO_NAME}" --public --source=. --remote=origin --push
  fi
  echo "Done. Repository pushed via gh."
  exit 0
fi

# ---------------------------------------------------------------------------
# Path 2: curl + Personal Access Token
# ---------------------------------------------------------------------------
echo "GitHub CLI not available/authenticated — falling back to curl + PAT."

if [[ -z "${GITHUB_USERNAME:-}" ]]; then
  read -r -p "Enter your GitHub username: " GITHUB_USERNAME
fi
if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  read -r -s -p "Enter your GitHub Personal Access Token (repo scope): " GITHUB_TOKEN
  echo
fi

echo "Creating public repo ${REPO_NAME} via the GitHub API..."
HTTP_CODE="$(curl -s -o /tmp/gh_create_resp.json -w "%{http_code}" \
  -X POST \
  -H "Authorization: token ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/user/repos \
  -d "{\"name\":\"${REPO_NAME}\",\"private\":false,\"description\":\"PRODIGY_FS_01 full-stack auth system\"}")"

if [[ "$HTTP_CODE" == "201" ]]; then
  echo "Repository created."
elif [[ "$HTTP_CODE" == "422" ]]; then
  echo "Repository already exists — continuing to push."
else
  echo "GitHub API returned HTTP ${HTTP_CODE}:"
  cat /tmp/gh_create_resp.json
  exit 1
fi

git remote remove origin 2>/dev/null || true
git remote add origin "https://${GITHUB_USERNAME}:${GITHUB_TOKEN}@github.com/${GITHUB_USERNAME}/${REPO_NAME}.git"
git push -u origin main

# Scrub the token from the stored remote URL.
git remote set-url origin "https://github.com/${GITHUB_USERNAME}/${REPO_NAME}.git"

echo "Done. Repository pushed: https://github.com/${GITHUB_USERNAME}/${REPO_NAME}"
