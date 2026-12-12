#!/usr/bin/env bash
# Retry Gradle once dependencies are rate-limited by Maven Central (HTTP 429).
# Deterministic build/test failures are returned immediately without retry.
set -euo pipefail

if [ "$#" -eq 0 ]; then
  echo "Usage: bash scripts/gradle-retry-429.sh <gradle-task-and-arguments...>" >&2
  exit 2
fi

max_attempts="${GRADLE_RETRY_ATTEMPTS:-3}"
attempt=1
log_file="${RUNNER_TEMP:-/tmp}/gradle-retry-429.log"

while [ "$attempt" -le "$max_attempts" ]; do
  echo "::group::Gradle attempt $attempt/$max_attempts: $*"
  set +e
  ./gradlew --no-daemon "$@" 2>&1 | tee "$log_file"
  status=${PIPESTATUS[0]}
  set -e
  echo "::endgroup::"

  if [ "$status" -eq 0 ]; then
    exit 0
  fi

  if ! grep -Eqi 'status code 429|HTTP[^0-9]*429|Too Many Requests' "$log_file"; then
    echo "Gradle failed for a non-rate-limit reason; not retrying." >&2
    exit "$status"
  fi

  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "Gradle still received HTTP 429 after $max_attempts attempts." >&2
    exit "$status"
  fi

  delay=$((attempt * 15))
  echo "::warning::Maven Central returned HTTP 429; retrying Gradle dependency resolution in ${delay}s."
  sleep "$delay"
  attempt=$((attempt + 1))
done
