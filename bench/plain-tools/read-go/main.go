// FR-008: go-yaml with Unmarshal into any. Reads a JSON list of YAML texts on stdin; prints typed JSON.
// Throw-away harness for SL-06: this branch never merges.
package main

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"time"

	"go.yaml.in/yaml/v4"
)

func toTyped(value any) any {
	switch typed := value.(type) {
	case time.Time:
		return map[string]any{"$timestamp": typed.Format(time.RFC3339Nano)}
	case []any:
		out := make([]any, len(typed))
		for index, item := range typed {
			out[index] = toTyped(item)
		}
		return out
	case map[string]any:
		out := map[string]any{}
		for key, item := range typed {
			out[key] = toTyped(item)
		}
		return out
	case map[any]any:
		out := map[string]any{}
		for key, item := range typed {
			out[fmt.Sprint(key)] = toTyped(item)
		}
		return out
	case float64:
		if math.IsInf(typed, 0) || math.IsNaN(typed) {
			return map[string]any{"$number": fmt.Sprint(typed)}
		}
	}
	return value
}

func loadWithGoYaml(texts []string) []map[string]any {
	results := make([]map[string]any, len(texts))
	for index, text := range texts {
		var value any
		if err := yaml.Unmarshal([]byte(text), &value); err != nil {
			results[index] = map[string]any{"error": err.Error()}
			continue
		}
		results[index] = map[string]any{"value": toTyped(value)}
	}
	return results
}

func main() {
	var texts []string
	if err := json.NewDecoder(os.Stdin).Decode(&texts); err != nil {
		panic(err)
	}
	if err := json.NewEncoder(os.Stdout).Encode(loadWithGoYaml(texts)); err != nil {
		panic(err)
	}
}
