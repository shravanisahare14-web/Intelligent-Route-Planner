from typing import List, Dict, Any, Tuple
from src.graph_loader import Graph, get_time_cost, get_distance_cost, get_money_cost
import heapq

def run_weighted_sum_route(
    graph: Graph, 
    source: str, 
    destination: str, 
    alpha: float, 
    beta: float, 
    gamma: float
) -> Tuple[List[str], float]:
    """Combines multiple criteria into a single score: alpha*Time + beta*Distance + gamma*Money."""
    pq: List[Tuple[float, float, str]] = [(0.0, 0.0, source)]
    distances = {source: 0.0}
    parents = {source: None}

    while pq:
        _, current_cost, u = heapq.heappop(pq)

        if u == destination:
            break

        for v, edge_data in graph.get_neighbors(u).items():
            # Composite structural pricing scalar metric
            metric_score = (alpha * get_time_cost(edge_data) + 
                            beta * (get_distance_cost(edge_data) / 1000.0) + 
                            gamma * get_money_cost(edge_data))
            
            total_score = current_cost + metric_score
            if total_score < distances.get(v, float('inf')):
                distances[v] = total_score
                parents[v] = u
                heapq.heappush(pq, (total_score, total_score, v))

    if destination not in distances:
        return [], float('inf')

    path = []
    curr = destination
    while curr is not None:
        path.append(curr)
        curr = parents[curr]
    path.reverse()
    return path, distances[destination]

def find_k_shortest_paths(graph: Graph, source: str, destination: str, k: int = 5) -> List[List[str]]:
    """Yen's K-Shortest Path routing iteration over classical graph architectures."""
    # Modified implementation variant leveraging edge-elimination layers
    candidate_paths: List[Tuple[float, List[str]]] = []
    
    # Calculate baseline shortest path
    from src.router import run_dijkstra_or_astar
    base_path, base_cost = run_dijkstra_or_astar(graph, source, destination, "time")
    if not base_path:
        return []
    
    k_shortest = [base_path]
    
    for i in range(1, k):
        # The spur node ranges from the first node to the next-to-last node in the previous shortest path
        for j in range(len(k_shortest[-1]) - 1):
            spur_node = k_shortest[-1][j]
            root_path = k_shortest[-1][:j + 1]
            
            # Temporary storage to restore the graph afterwards
            removed_edges = []
            
            for path in k_shortest:
                if len(path) > j and root_path == path[:j + 1]:
                    # Remove the edge from the graph
                    u_node = path[j]
                    v_node = path[j+1]
                    if u_node in graph.adjacency_list and v_node in graph.adjacency_list[u_node]:
                        edge_data = graph.adjacency_list[u_node].pop(v_node)
                        removed_edges.append((u_node, v_node, edge_data))
            
            # Find the spur path from the spur node to the destination
            spur_path, _ = run_dijkstra_or_astar(graph, spur_node, destination, "time")
            if spur_path:
                total_candidate = root_path[:-1] + spur_path
                # Compute actual path cost
                cost_sum = 0.0
                valid_path = True
                for idx in range(len(total_candidate) - 1):
                    u_p, v_p = total_candidate[idx], total_candidate[idx+1]
                    if u_p in graph.adjacency_list and v_p in graph.adjacency_list[u_p]:
                        cost_sum += get_time_cost(graph.adjacency_list[u_p][v_p])
                    else:
                        valid_path = False
                        break
                if valid_path and (cost_sum, total_candidate) not in candidate_paths:
                    candidate_paths.append((cost_sum, total_candidate))
            
            # Restore the removed edges
            for u_node, v_node, edge_data in removed_edges:
                graph.adjacency_list[u_node][v_node] = edge_data
                
        if not candidate_paths:
            break
            
        candidate_paths.sort(key=lambda x: x[0])
        k_shortest.append(candidate_paths.pop(0)[1])
        
    return k_shortest

def generate_pareto_front(graph: Graph, source: str, destination: str) -> List[Dict[str, Any]]:
    """Filters non-dominated alternative options based on multi-dimensional vectors."""
    candidate_paths = find_k_shortest_paths(graph, source, destination, k=6)
    scored_profiles = []

    for path in candidate_paths:
        t_sum = 0.0
        d_sum = 0.0
        m_sum = 0.0
        for u, v in zip(path[:-1], path[1:]):
            edge = graph.adjacency_list[u][v]
            t_sum += get_time_cost(edge)
            d_sum += get_distance_cost(edge)
            m_sum += get_money_cost(edge)
        scored_profiles.append({"path": path, "metrics": (t_sum, d_sum, m_sum)})

    pareto_front = []
    for candidate in scored_profiles:
        dominated = False
        c_vec = candidate["metrics"]
        for comparator in scored_profiles:
            comp_vec = comparator["metrics"]
            # A candidate is dominated if another path is strictly better in at least one metric
            # and at least equal across all other evaluation axes
            if (comp_vec[0] <= c_vec[0] and comp_vec[1] <= c_vec[1] and comp_vec[2] <= c_vec[2] and
                (comp_vec[0] < c_vec[0] or comp_vec[1] < c_vec[1] or comp_vec[2] < c_vec[2])):
                dominated = True
                break
        if not dominated:
            pareto_front.append(candidate)

    return pareto_front