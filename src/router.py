import heapq
import math
from typing import List, Dict, str, Tuple, Optional, Any
from src.graph_loader import Graph, get_time_cost, get_distance_cost, get_money_cost, get_eco_cost

def calculate_haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius_earth = 6371000.0  # Mean radius in meters
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = (math.sin(delta_lat / 2.0) ** 2 + 
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * (math.sin(delta_lon / 2.0) ** 2))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return radius_earth * c

def compute_astar_heuristic(graph: Graph, current_node: str, target_node: str) -> float:
    """Computes an optimistic travel time lower-bound based on straight-line speeds (90km/h)."""
    if current_node not in graph.nodes_metadata or target_node not in graph.nodes_metadata:
        return 0.0
    c1 = graph.nodes_metadata[current_node]
    c2 = graph.nodes_metadata[target_node]
    dist_meters = calculate_haversine_meters(c1["lat"], c1["lon"], c2["lat"], c2["lon"])
    max_velocity_mps = 90.0 * 1000.0 / 3600.0
    return dist_meters / max_velocity_mps

def run_dijkstra_or_astar(
    graph: Graph, 
    source: str, 
    destination: str, 
    objective: str = "time"
) -> Tuple[List[str], float]:
    cost_selectors = {
        "time": get_time_cost,
        "distance": get_distance_cost,
        "money": get_money_cost,
        "eco": get_eco_cost
    }
    cost_fn = cost_selectors.get(objective, get_time_cost)

    # Priority Queue elements: (priority_score, current_node_cost, node_id)
    pq: List[Tuple[float, float, str]] = [(0.0, 0.0, source)]
    
    distances: Dict[str, float] = {source: 0.0}
    parents: Dict[str, Optional[str]] = {source: None}
    visited_nodes = set()

    while pq:
        _, current_cost, u = heapq.heappop(pq)

        if u in visited_nodes:
            continue
        visited_nodes.add(u)

        if u == destination:
            break

        for v, edge_data in graph.get_neighbors(u).items():
            if v in visited_nodes:
                continue
            
            incremental_cost = cost_fn(edge_data)
            total_score = current_cost + incremental_cost

            if total_score < distances.get(v, float('inf')):
                distances[v] = total_score
                parents[v] = u
                
                # Apply A* heuristic bias only when optimizing for time execution paths
                heuristic_bias = compute_astar_heuristic(graph, v, destination) if objective == "time" else 0.0
                heapq.heappush(pq, (total_score + heuristic_bias, total_score, v))

    if destination not in distances:
        return [], float('inf')

    # Path reconstruction
    reconstructed_path: List[str] = []
    trace_node: Optional[str] = destination
    while trace_node is not None:
        reconstructed_path.append(trace_node)
        trace_node = parents[trace_node]
    reconstructed_path.reverse()

    return reconstructed_path, distances[destination]

def route_with_turn_penalties(
    graph: Graph, 
    source: str, 
    destination: str, 
    turn_penalty_seconds: float = 12.0
) -> Tuple[List[str], float]:
    """State-expanded SSSP routing tracking (current_node, arrival_parent_node)."""
    # Min-Heap priorities entry: (accumulated_cost, current_node, parent_node)
    pq: List[Tuple[float, str, Optional[str]]] = [(0.0, source, None)]
    tracking_costs: Dict[Tuple[str, Optional[str]], float] = {(source, None): 0.0}
    back_pointers: Dict[Tuple[str, Optional[str]], Tuple[str, Optional[str]]] = {}

    final_state: Optional[Tuple[str, Optional[str]]] = None

    while pq:
        cost, u, prev = heapq.heappop(pq)

        if cost > tracking_costs.get((u, prev), float('inf')):
            continue

        if u == destination:
            final_state = (u, prev)
            break

        for v, edge_data in graph.get_neighbors(u).items():
            edge_traversal_cost = get_time_cost(edge_data)
            
            # Penalize path if this transition implies changing roads
            penalty = 0.0
            if prev is not None and prev != u:
                penalty = turn_penalty_seconds
            
            total_calculated_cost = cost + edge_traversal_cost + penalty
            state_key = (v, u)

            if total_calculated_cost < tracking_costs.get(state_key, float('inf')):
                tracking_costs[state_key] = total_calculated_cost
                back_pointers[state_key] = (u, prev)
                heapq.heappush(pq, (total_calculated_cost, v, u))

    if not final_state:
        return [], float('inf')

    # Trace back-pointers for path reconstruction
    path: List[str] = []
    curr = final_state
    while curr in back_pointers:
        path.append(curr[0])
        curr = back_pointers[curr]
    path.append(source)
    path.reverse()

    return path, tracking_costs[final_state]