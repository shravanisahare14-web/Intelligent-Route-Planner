import heapq
import math
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Complete Premium Routing Metadata Network Architecture
GRAPH_NETWORK = {
    "A": {"name": "Mall", "x": 80, "y": 180, "neighbors": {"B": {"dist": 1.2, "toll": 0, "traffic": 1.0}, "G": {"dist": 2.0, "toll": 40, "traffic": 1.4}}},
    "B": {"name": "Home", "x": 220, "y": 100, "neighbors": {"A": {"dist": 1.2, "toll": 0, "traffic": 1.0}, "C": {"dist": 1.8, "toll": 0, "traffic": 1.1}, "D": {"dist": 1.3, "toll": 20, "traffic": 1.3}}},
    "C": {"name": "College", "x": 420, "y": 100, "neighbors": {"B": {"dist": 1.8, "toll": 0, "traffic": 1.1}, "D": {"dist": 1.2, "toll": 0, "traffic": 1.2}, "F": {"dist": 2.1, "toll": 0, "traffic": 1.0}}},
    "D": {"name": "Office", "x": 340, "y": 220, "neighbors": {"B": {"dist": 1.3, "toll": 20, "traffic": 1.3}, "C": {"dist": 1.2, "toll": 0, "traffic": 1.2}, "E": {"dist": 1.2, "toll": 30, "traffic": 1.5}, "H": {"dist": 1.9, "toll": 50, "traffic": 1.1}}},
    "E": {"name": "Hospital", "x": 540, "y": 220, "neighbors": {"D": {"dist": 1.2, "toll": 30, "traffic": 1.5}, "F": {"dist": 1.7, "toll": 0, "traffic": 1.2}, "I": {"dist": 2.3, "toll": 0, "traffic": 1.3}}},
    "F": {"name": "Park", "x": 680, "y": 130, "neighbors": {"C": {"dist": 2.1, "toll": 0, "traffic": 1.0}, "E": {"dist": 1.7, "toll": 0, "traffic": 1.2}, "J": {"dist": 3.2, "toll": 0, "traffic": 1.1}}},
    "G": {"name": "Station", "x": 180, "y": 340, "neighbors": {"A": {"dist": 2.0, "toll": 40, "traffic": 1.4}, "H": {"dist": 1.4, "toll": 0, "traffic": 1.2}}},
    "H": {"name": "Airport", "x": 460, "y": 350, "neighbors": {"D": {"dist": 1.9, "toll": 50, "traffic": 1.1}, "G": {"dist": 1.4, "toll": 0, "traffic": 1.2}, "I": {"dist": 1.3, "toll": 0, "traffic": 1.4}}},
    "I": {"name": "Hub_I", "x": 600, "y": 350, "neighbors": {"E": {"dist": 2.3, "toll": 0, "traffic": 1.3}, "H": {"dist": 1.3, "toll": 0, "traffic": 1.4}, "J": {"dist": 1.3, "toll": 0, "traffic": 1.1}}},
    "J": {"name": "Station_J", "x": 740, "y": 280, "neighbors": {"F": {"dist": 3.2, "toll": 0, "traffic": 1.1}, "I": {"dist": 1.3, "toll": 0, "traffic": 1.1}}}
}

NAME_TO_KEY = {info["name"]: key for key, info in GRAPH_NETWORK.items()}

# --- UTILITY METRIC CALCULATOR ---
def compute_weight(u, v, objective, avoid_tolls, live_traffic):
    edge_data = GRAPH_NETWORK[u]["neighbors"][v]
    toll_penalty = edge_data["toll"] * 15.0 if (avoid_tolls and edge_data["toll"] > 0) else 0.0
    traffic_mult = edge_data["traffic"] if live_traffic else 1.0
    
    if objective == "time":
        return (edge_data["dist"] * traffic_mult * 1.5) + toll_penalty
    elif objective == "eco":
        return (edge_data["dist"] * (traffic_mult ** 0.5)) + toll_penalty
    return edge_data["dist"] + toll_penalty

# --- 1. DIJKSTRA ENGINE ---
def run_dijkstra(start, end, objective, avoid_tolls, live_traffic):
    queue = [(0.0, start, [start])]
    visited = set()
    while queue:
        (cost, current, path) = heapq.heappop(queue)
        if current == end: return path
        if current in visited: continue
        visited.add(current)
        for neighbor in GRAPH_NETWORK[current]["neighbors"]:
            if neighbor not in visited:
                w = compute_weight(current, neighbor, objective, avoid_tolls, live_traffic)
                heapq.heappush(queue, (cost + w, neighbor, path + [neighbor]))
    return [start]

# --- 2. BELLMAN-FORD ENGINE ---
def run_bellman_ford(start, end, objective, avoid_tolls, live_traffic):
    distance = {node: float('inf') for node in GRAPH_NETWORK}
    parent = {node: None for node in GRAPH_NETWORK}
    distance[start] = 0.0

    # Relax edges V-1 times
    for _ in range(len(GRAPH_NETWORK) - 1):
        for u in GRAPH_NETWORK:
            for v in GRAPH_NETWORK[u]["neighbors"]:
                w = compute_weight(u, v, objective, avoid_tolls, live_traffic)
                if distance[u] + w < distance[v]:
                    distance[v] = distance[u] + w
                    parent[v] = u

    path = []
    curr = end
    while curr is not None:
        path.append(curr)
        curr = parent[curr]
    path.reverse()
    return path if path[0] == start else [start]

# --- 3. A* MATRIX ENGINE WITH PIXEL HEURISTICS ---
def run_a_star(start, end, objective, avoid_tolls, live_traffic):
    def heuristic(node1, node2):
        # Coordinates straight-line distance mapping estimation
        p1, p2 = GRAPH_NETWORK[node1], GRAPH_NETWORK[node2]
        return math.sqrt((p1["x"] - p2["x"])**2 + (p1["y"] - p2["y"])**2) / 200.0

    queue = [(0.0 + heuristic(start, end), 0.0, start, [start])]
    g_score = {node: float('inf') for node in GRAPH_NETWORK}
    g_score[start] = 0.0

    while queue:
        (_, g, current, path) = heapq.heappop(queue)
        if current == end: return path
        for neighbor in GRAPH_NETWORK[current]["neighbors"]:
            tentative_g = g + compute_weight(current, neighbor, objective, avoid_tolls, live_traffic)
            if tentative_g < g_score[neighbor]:
                g_score[neighbor] = tentative_g
                f_score = tentative_g + heuristic(neighbor, end)
                heapq.heappush(queue, (f_score, tentative_g, neighbor, path + [neighbor]))
    return [start]

# --- TRAVERSAL TRACES LOGGERS ---
def compute_bfs_trace(start):
    visited, queue, trace = [start], [start], []
    while queue:
        node = queue.pop(0)
        trace.append(node)
        for n in sorted(GRAPH_NETWORK[node]["neighbors"].keys()):
            if n not in visited:
                visited.append(n)
                queue.append(n)
    return " → ".join(trace)

def compute_dfs_trace(start):
    visited, trace = [], []
    def dfs(n):
        visited.append(n)
        trace.append(n)
        for neighbor in sorted(GRAPH_NETWORK[n]["neighbors"].keys()):
            if neighbor not in visited: dfs(neighbor)
    dfs(start)
    return " → ".join(trace)

# --- MIDDLEWARE REST ROUTE ---
@app.route('/api/v1/route', methods=['POST'])
def process_routing_pipeline():
    try:
        payload = request.get_json() or {}
        source_name = payload.get("source", "Mall")
        dest_name = payload.get("destination", "Station_J")
        algo_choice = payload.get("algorithm", "Dijkstra")
        objective = payload.get("objective", "distance")
        avoid_tolls = payload.get("avoid_tolls", True)
        live_traffic = payload.get("live_traffic", True)

        source_id = NAME_TO_KEY.get(source_name, "A")
        dest_id = NAME_TO_KEY.get(dest_name, "J")

        # Route through selected mathematical engine
        if "Bellman" in algo_choice:
            optimal_path = run_bellman_ford(source_id, dest_id, objective, avoid_tolls, live_traffic)
        elif "A*" in algo_choice or "Search" in algo_choice:
            optimal_path = run_a_star(source_id, dest_id, objective, avoid_tolls, live_traffic)
        else:
            optimal_path = run_dijkstra(source_id, dest_id, objective, avoid_tolls, live_traffic)

        # Calculate live metric arrays
        total_distance, total_tolls, total_time_minutes = 0.0, 0, 0.0
        for i in range(len(optimal_path) - 1):
            u, v = optimal_path[i], optimal_path[i+1]
            edge = GRAPH_NETWORK[u]["neighbors"][v]
            total_distance += edge["dist"]
            total_tolls += edge["toll"]
            
            # Base speed parameters handling calculation adjustments
            base_speed = 30.0 if objective == "distance" else 45.0
            total_time_minutes += (edge["dist"] / base_speed) * 60.0 * (edge["traffic"] if live_traffic else 1.0)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    return jsonify({
        "path_nodes": optimal_path,
        "distance": f"{total_distance:.1f} km",
        "eta": f"{total_time_minutes:.1f} min",
        "tolls": f"₹{total_tolls}",
        "segments": str(max(0, len(optimal_path) - 1)),
        "bfs_trace": compute_bfs_trace(source_id),
        "dfs_trace": compute_dfs_trace(source_id)
    }), 200

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)