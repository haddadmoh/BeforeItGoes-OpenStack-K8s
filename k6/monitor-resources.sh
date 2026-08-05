#!/usr/bin/env bash

set -uo pipefail

NAMESPACE="${1:-beforeitgoes}"
OUTPUT_DIR="${2:-k6-results/resources}"
INTERVAL="${3:-15}"

PODS_CSV="${OUTPUT_DIR}/pod-resources.csv"
NODES_CSV="${OUTPUT_DIR}/node-resources.csv"
STATUS_LOG="${OUTPUT_DIR}/pod-stability.log"
MONITOR_LOG="${OUTPUT_DIR}/monitor.log"

mkdir -p "${OUTPUT_DIR}"

echo "timestamp,pod,container,cpu,memory" > "${PODS_CSV}"
echo "timestamp,node,cpu,cpu_percent,memory,memory_percent" > "${NODES_CSV}"

{
    echo "Resource monitoring started"
    echo "Namespace : ${NAMESPACE}"
    echo "Interval  : ${INTERVAL}s"
    echo "Output    : ${OUTPUT_DIR}"
    echo "Started   : $(date --iso-8601=seconds)"
} | tee "${MONITOR_LOG}"

stop_monitoring() {
    {
        echo "Resource monitoring stopped"
        echo "Stopped: $(date --iso-8601=seconds)"
    } | tee -a "${MONITOR_LOG}"

    exit 0
}

trap stop_monitoring TERM INT

while true; do
    TIMESTAMP="$(date --iso-8601=seconds)"

    if ! kubectl top pods \
        -n "${NAMESPACE}" \
        --containers \
        --no-headers 2>/dev/null |
        awk -v timestamp="${TIMESTAMP}" '
            {
                print timestamp "," $1 "," $2 "," $3 "," $4
            }
        ' >> "${PODS_CSV}"; then

        echo "${TIMESTAMP} - Unable to collect pod metrics" \
            >> "${MONITOR_LOG}"
    fi

    if ! kubectl top nodes --no-headers 2>/dev/null |
        awk -v timestamp="${TIMESTAMP}" '
            {
                print timestamp "," $1 "," $2 "," $3 "," $4 "," $5
            }
        ' >> "${NODES_CSV}"; then

        echo "${TIMESTAMP} - Unable to collect node metrics" \
            >> "${MONITOR_LOG}"
    fi

    {
        echo "===== ${TIMESTAMP} ====="

        kubectl get pods \
            -n "${NAMESPACE}" \
            -o custom-columns='POD:.metadata.name,READY:.status.containerStatuses[*].ready,RESTARTS:.status.containerStatuses[*].restartCount,STATUS:.status.phase,NODE:.spec.nodeName'

        echo
    } >> "${STATUS_LOG}" 2>&1

    sleep "${INTERVAL}"
done
