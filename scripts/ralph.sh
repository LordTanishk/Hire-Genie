#!/bin/bash
# Ralph Loop Executor - Project Integrated
# Usage: ./scripts/ralph.sh [max_iterations] [tool: amp|claude]

MAX_ITERATIONS=${1:-5}
TOOL=${2:-"amp"}
PROMPT_FILE="prompt.md"

echo "🚀 Starting Ralph Loop ($TOOL) - Max Iterations: $MAX_ITERATIONS"

for i in $(seq 1 $MAX_ITERATIONS); do
  echo "---------------------------------------------------------------"
  echo "Iteration $i of $MAX_ITERATIONS"
  echo "---------------------------------------------------------------"

  if [ "$TOOL" == "amp" ]; then
    OUTPUT=$(cat "$PROMPT_FILE" | amp --dangerously-allow-all 2>&1)
  else
    OUTPUT=$(claude --dangerously-skip-permissions --print < "$PROMPT_FILE" 2>&1)
  fi

  echo "$OUTPUT"

  if echo "$OUTPUT" | grep -q "<promise>COMPLETE</promise>"; then
    echo "✅ Ralph completed the task successfully!"
    exit 0
  fi

  echo "Iteration $i done. Continuing..."
  sleep 2
done

echo "⚠️ Ralph reached max iterations without completion signal."
exit 1
