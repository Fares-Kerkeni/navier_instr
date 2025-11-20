#!/usr/bin/env python3
"""
Broker MQTT Simple - Temporaire en attendant Mosquitto
Ce broker Python simple permet de tester sans avoir Mosquitto installé
"""

import socket
import threading
import json
from typing import Dict, Set
import time

class SimpleMQTTBroker:
    def __init__(self, host='0.0.0.0', port=1883):
        self.host = host
        self.port = port
        self.clients: Dict[str, socket.socket] = {}
        self.subscriptions: Dict[str, Set[str]] = {}  # topic -> set of client_ids
        self.running = False

    def start(self):
        """Démarre le broker"""
        self.running = True
        server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

        try:
            server_socket.bind((self.host, self.port))
            server_socket.listen(5)
            print(f"""
============================================================
🦟 BROKER MQTT SIMPLE (Temporaire)
============================================================
🌐 Host: {self.host}
🔌 Port: {self.port}
⚠️  Note: Broker Python simple en attendant Mosquitto
============================================================
✅ En écoute...
""")

            while self.running:
                try:
                    client_socket, address = server_socket.accept()
                    client_id = f"client_{address[0]}_{address[1]}"
                    self.clients[client_id] = client_socket
                    print(f"✅ Connexion: {client_id}")

                    # Gérer le client dans un thread
                    thread = threading.Thread(
                        target=self.handle_client,
                        args=(client_id, client_socket)
                    )
                    thread.daemon = True
                    thread.start()

                except Exception as e:
                    if self.running:
                        print(f"❌ Erreur acceptation: {e}")

        except Exception as e:
            print(f"❌ Erreur serveur: {e}")
        finally:
            server_socket.close()

    def handle_client(self, client_id: str, client_socket: socket.socket):
        """Gère un client"""
        try:
            while self.running:
                data = client_socket.recv(4096)
                if not data:
                    break

                # Traiter les données MQTT (simplifié)
                print(f"📨 Données reçues de {client_id}: {len(data)} bytes")

        except Exception as e:
            print(f"❌ Erreur client {client_id}: {e}")
        finally:
            if client_id in self.clients:
                del self.clients[client_id]
            client_socket.close()
            print(f"🔌 Déconnexion: {client_id}")

    def stop(self):
        """Arrête le broker"""
        self.running = False
        for client_socket in self.clients.values():
            client_socket.close()
        self.clients.clear()

if __name__ == "__main__":
    print("""
⚠️  BROKER MQTT SIMPLE - MODE TEMPORAIRE
=========================================
Ce broker simple est un remplacement temporaire pour Mosquitto.
Il permet de tester la connexion en attendant que Mosquitto soit installé.

Pour installer Mosquitto (en cours):
  brew install mosquitto

Une fois installé, utilisez plutôt le vrai Mosquitto.
=========================================
""")

    broker = SimpleMQTTBroker()
    try:
        broker.start()
    except KeyboardInterrupt:
        print("\n🛑 Arrêt du broker...")
        broker.stop()
