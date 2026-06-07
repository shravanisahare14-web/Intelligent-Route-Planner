from typing import Tuple
from src.graph_loader import Graph

def apply_dynamic_traffic_jam(graph: Graph, u: str, v: str, surge_factor: float) -> None:
    """Simulates real-time congestion spikes along a targeted road segment."""
    if u in graph.adjacency_list and v in graph.adjacency_list[u]:
        graph.adjacency_list[u][v]["traffic_factor"] = surge_factor

def apply_temporary_road_closure(graph: Graph, u: str, v: str) -> None:
    """Simulates unexpected incidents or construction by severing an edge."""
    if u in graph.adjacency_list and v in graph.adjacency_list[u]:
        del graph.adjacency_list[u][v]