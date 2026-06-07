import csv
from typing import Dict, Any, List

class Graph:
    def __init__(self):
        # Structured Adjacency List: u -> v -> key/value properties
        self.adjacency_list: Dict[str, Dict[str, Dict[str, Any]]] = {}
        # Stores latitude/longitude coordinates per key node
        self.nodes_metadata: Dict[str, Dict[str, float]] = {}

    def add_node_metadata(self, node_id: str, lat: float, lon: float) -> None:
        if node_id not in self.nodes_metadata:
            self.nodes_metadata[node_id] = {"lat": lat, "lon": lon}

    def add_directed_edge(self, u: str, v: str, attrs: Dict[str, Any]) -> None:
        if u not in self.adjacency_list:
            self.adjacency_list[u] = {}
        self.adjacency_list[u][v] = attrs

    def get_neighbors(self, u: str) -> Dict[str, Dict[str, Any]]:
        return self.adjacency_list.get(u, {})

    def get_all_nodes(self) -> List[str]:
        nodes = set(self.adjacency_list.keys())
        for u in self.adjacency_list:
            for v in self.adjacency_list[u]:
                nodes.add(v)
        return list(nodes)

def load_graph_from_csv(csv_path: str) -> Graph:
    graph = Graph()
    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            u, v = row["u"], row["v"]
            lat_u, lon_u = float(row["lat_u"]), float(row["lon_u"])
            lat_v, lon_v = float(row["lat_v"]), float(row["lon_v"])
            
            graph.add_node_metadata(u, lat_u, lon_u)
            graph.add_node_metadata(v, lat_v, lon_v)

            distance = float(row["distance_m"])
            speed = float(row["speed_kph"])
            # base_time = distance / speed in meters per second
            base_seconds = distance / (speed * 1000.0 / 3600.0)

            edge_attributes = {
                "distance_m": distance,
                "speed_kph": speed,
                "base_sec": base_seconds,
                "toll": int(row["toll"]),
                "one_way": int(row["one_way"]),
                "road_class": row["road_class"],
                "traffic_factor": 1.0  # Dynamic coefficient baseline
            }
            graph.add_directed_edge(u, v, edge_attributes)
    return graph

# Cost assessment targets
def get_time_cost(edge: Dict[str, Any]) -> float:
    return edge["base_sec"] * edge.get("traffic_factor", 1.0)

def get_distance_cost(edge: Dict[str, Any]) -> float:
    return edge["distance_m"]

def get_money_cost(edge: Dict[str, Any]) -> float:
    return float(edge["toll"] * 15.0)  # Assume flat 15 currency units per toll barrier

def get_eco_cost(edge: Dict[str, Any]) -> float:
    # Primary highways offer better fuel efficiency factors
    class_modifier = 0.85 if edge["road_class"] == "primary" else 1.05
    return edge["distance_m"] * class_modifier