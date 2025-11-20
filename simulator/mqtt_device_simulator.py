#!/usr/bin/env python3
"""
Simulateur MQTT d'appareil Legend'AIR avec connexion Supabase
Se connecte comme un vrai appareil et insère les données dans la base
"""

import json
import time
import random
import uuid
import os
from datetime import datetime
from typing import Dict, Any
from supabase import create_client, Client

class MQTTLegendAirSimulator:
    def __init__(self, device_id: str, serial_number: str):
        self.device_id = device_id
        self.serial_number = serial_number
        self.is_running = False

        # Initialiser Supabase
        supabase_url = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
        supabase_key = os.getenv('SUPABASE_SERVICE_ROLE_KEY')  # Service role key pour insert

        if not supabase_url or not supabase_key:
            raise ValueError("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définis")

        self.supabase: Client = create_client(supabase_url, supabase_key)

        # Paramètres de simulation
        self.temperature = 22.0
        self.humidity = 45.0
        self.pressure = 1013.25
        self.flow_rate = 28.3
        self.battery_level = 100.0
        self.latitude = 48.8566  # Paris
        self.longitude = 2.3522

        # Limites pour alertes
        self.limits = {
            'temperature': {'min': 15.0, 'max': 30.0},
            'humidity': {'min': 30.0, 'max': 70.0},
            'pressure': {'min': 980.0, 'max': 1050.0},
            'flow_rate': {'min': 10.0, 'max': 100.0},
            'battery': {'min': 20.0}
        }

    def connect_device(self):
        """Marque l'appareil comme connecté dans la base"""
        try:
            now = datetime.now().isoformat()

            # Update device status to online
            result = self.supabase.table('devices').update({
                'status': 'online',
                'last_connect_time': now,
                'last_activity_time': now,
                'updated_at': now
            }).eq('id', self.device_id).execute()

            # Create lifecycle event
            self.supabase.table('device_lifecycle_events').insert({
                'device_id': self.device_id,
                'event_type': 'CONNECTED',
                'event_data': {
                    'ip_address': '192.168.1.100',
                    'user_agent': 'Legend\'AIR/1.0',
                    'connection_type': 'MQTT'
                }
            }).execute()

            print(f"✅ Appareil {self.serial_number} connecté")
            return True

        except Exception as e:
            print(f"❌ Erreur de connexion: {e}")
            return False

    def disconnect_device(self):
        """Marque l'appareil comme déconnecté"""
        try:
            now = datetime.now().isoformat()

            # Update device status to offline
            self.supabase.table('devices').update({
                'status': 'offline',
                'last_disconnect_time': now,
                'updated_at': now
            }).eq('id', self.device_id).execute()

            # Create lifecycle event
            self.supabase.table('device_lifecycle_events').insert({
                'device_id': self.device_id,
                'event_type': 'DISCONNECTED',
                'event_data': {
                    'reason': 'manual_stop',
                    'duration_seconds': int(time.time())
                }
            }).execute()

            print(f"🔌 Appareil {self.serial_number} déconnecté")
            return True

        except Exception as e:
            print(f"❌ Erreur de déconnexion: {e}")
            return False

    def generate_telemetry(self) -> Dict[str, Any]:
        """Génère des données de télémétrie réalistes"""

        # Variation naturelle
        self.temperature += random.uniform(-0.5, 0.5)
        self.humidity += random.uniform(-2, 2)
        self.pressure += random.uniform(-1, 1)
        self.flow_rate += random.uniform(-2, 2)
        self.battery_level = max(0, self.battery_level - random.uniform(0, 0.1))

        # Petites variations GPS
        self.latitude += random.uniform(-0.0001, 0.0001)
        self.longitude += random.uniform(-0.0001, 0.0001)

        # Contraindre les valeurs
        self.temperature = max(10, min(35, self.temperature))
        self.humidity = max(20, min(90, self.humidity))
        self.pressure = max(950, min(1080, self.pressure))
        self.flow_rate = max(0, min(120, self.flow_rate))

        return {
            'device_id': self.device_id,
            'ts': int(time.time() * 1000),
            'temperature': round(self.temperature, 2),
            'humidity': round(self.humidity, 2),
            'pressure': round(self.pressure, 2),
            'flow_rate': round(self.flow_rate, 2),
            'battery_level': round(self.battery_level, 2),
            'latitude': round(self.latitude, 7),
            'longitude': round(self.longitude, 7),
            'air_quality_index': random.randint(0, 500),
            'particle_count': random.randint(0, 10000),
            'sampling_duration': random.randint(60, 3600)
        }

    def send_telemetry(self, telemetry: Dict[str, Any]) -> bool:
        """Envoie la télémétrie à Supabase"""
        try:
            # Insert telemetry
            self.supabase.table('device_telemetry').insert(telemetry).execute()

            # Update device last_seen and location
            self.supabase.table('devices').update({
                'last_seen': datetime.fromtimestamp(telemetry['ts'] / 1000).isoformat(),
                'last_activity_time': datetime.now().isoformat(),
                'location': f"POINT({telemetry['longitude']} {telemetry['latitude']})"
            }).eq('id', self.device_id).execute()

            return True

        except Exception as e:
            print(f"❌ Erreur d'envoi télémétrie: {e}")
            return False

    def check_and_send_alerts(self, telemetry: Dict[str, Any]) -> int:
        """Vérifie et envoie les alertes à Supabase"""
        alerts_sent = 0

        try:
            # Température haute
            if telemetry['temperature'] > self.limits['temperature']['max']:
                self.supabase.table('device_alerts').insert({
                    'device_id': self.device_id,
                    'alert_type': 't-h',
                    'severity': 'crt',
                    'message': f"Température élevée: {telemetry['temperature']}°C",
                    'alert_data': {'value': telemetry['temperature'], 'limit': self.limits['temperature']['max']},
                    'is_acknowledged': False
                }).execute()
                alerts_sent += 1

            # Température basse
            elif telemetry['temperature'] < self.limits['temperature']['min']:
                self.supabase.table('device_alerts').insert({
                    'device_id': self.device_id,
                    'alert_type': 't-l',
                    'severity': 'n-crt',
                    'message': f"Température basse: {telemetry['temperature']}°C",
                    'alert_data': {'value': telemetry['temperature'], 'limit': self.limits['temperature']['min']},
                    'is_acknowledged': False
                }).execute()
                alerts_sent += 1

            # Humidité haute
            if telemetry['humidity'] > self.limits['humidity']['max']:
                self.supabase.table('device_alerts').insert({
                    'device_id': self.device_id,
                    'alert_type': 'h-h',
                    'severity': 'n-crt',
                    'message': f"Humidité élevée: {telemetry['humidity']}%",
                    'alert_data': {'value': telemetry['humidity'], 'limit': self.limits['humidity']['max']},
                    'is_acknowledged': False
                }).execute()
                alerts_sent += 1

            # Batterie faible
            if telemetry['battery_level'] < self.limits['battery']['min']:
                self.supabase.table('device_alerts').insert({
                    'device_id': self.device_id,
                    'alert_type': 'lb',
                    'severity': 'crt',
                    'message': f"Batterie faible: {telemetry['battery_level']}%",
                    'alert_data': {'value': telemetry['battery_level'], 'limit': self.limits['battery']['min']},
                    'is_acknowledged': False
                }).execute()
                alerts_sent += 1

            # Débit faible
            if telemetry['flow_rate'] < self.limits['flow_rate']['min']:
                self.supabase.table('device_alerts').insert({
                    'device_id': self.device_id,
                    'alert_type': 'f-l',
                    'severity': 'crt',
                    'message': f"Débit faible: {telemetry['flow_rate']} L/min",
                    'alert_data': {'value': telemetry['flow_rate'], 'limit': self.limits['flow_rate']['min']},
                    'is_acknowledged': False
                }).execute()
                alerts_sent += 1

        except Exception as e:
            print(f"❌ Erreur création alertes: {e}")

        return alerts_sent

    def print_telemetry(self, telemetry: Dict[str, Any], alerts_count: int):
        """Affiche la télémétrie"""
        timestamp = datetime.fromtimestamp(telemetry['ts'] / 1000)

        print(f"\n{'='*60}")
        print(f"🔹 Appareil: {self.serial_number} (ID: {self.device_id[:8]}...)")
        print(f"🕐 {timestamp.strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}")
        print(f"🌡️  Température: {telemetry['temperature']:.2f}°C")
        print(f"💧 Humidité: {telemetry['humidity']:.2f}%")
        print(f"🌪️  Pression: {telemetry['pressure']:.2f} hPa")
        print(f"💨 Débit: {telemetry['flow_rate']:.2f} L/min")
        print(f"🔋 Batterie: {telemetry['battery_level']:.2f}%")
        print(f"📍 GPS: {telemetry['latitude']:.6f}, {telemetry['longitude']:.6f}")
        print(f"🌫️  AQI: {telemetry['air_quality_index']}")
        print(f"⚫ Particules: {telemetry['particle_count']}")

        if alerts_count > 0:
            print(f"\n⚠️  {alerts_count} alerte(s) créée(s)")
        else:
            print(f"\n✅ Aucune alerte")

        print(f"{'='*60}\n")

    def run_simulation(self, interval: int = 10, duration: int = None):
        """
        Lance la simulation complète

        Args:
            interval: Intervalle entre chaque envoi (secondes)
            duration: Durée totale (secondes, None = infini)
        """
        print(f"\n{'='*60}")
        print(f"🚀 SIMULATEUR LEGEND'AIR MQTT + SUPABASE")
        print(f"{'='*60}")
        print(f"📱 Appareil: {self.serial_number}")
        print(f"🆔 Device ID: {self.device_id}")
        print(f"⏱️  Intervalle: {interval}s")
        print(f"⏳ Durée: {'∞' if duration is None else f'{duration}s'}")
        print(f"\nAppuyez sur Ctrl+C pour arrêter\n")

        # Connexion de l'appareil
        if not self.connect_device():
            print("❌ Échec de la connexion de l'appareil")
            return

        self.is_running = True
        start_time = time.time()
        iteration = 0

        try:
            while self.is_running:
                # Vérifier la durée
                if duration and (time.time() - start_time) >= duration:
                    break

                iteration += 1

                # Générer télémétrie
                telemetry = self.generate_telemetry()

                # Envoyer à Supabase
                if self.send_telemetry(telemetry):
                    # Vérifier et créer alertes
                    alerts_count = self.check_and_send_alerts(telemetry)

                    # Afficher
                    self.print_telemetry(telemetry, alerts_count)
                    print(f"✅ Données envoyées à Supabase (Itération {iteration})")
                else:
                    print(f"❌ Échec d'envoi (Itération {iteration})")

                # Attendre
                time.sleep(interval)

        except KeyboardInterrupt:
            print(f"\n\n⏹️  Simulation arrêtée après {iteration} itérations")

        finally:
            # Déconnexion propre
            self.disconnect_device()
            self.is_running = False

            print(f"\n{'='*60}")
            print(f"📊 STATISTIQUES")
            print(f"{'='*60}")
            print(f"⏱️  Durée totale: {int(time.time() - start_time)}s")
            print(f"📨 Envois réussis: {iteration}")
            print(f"⚡ Taux: {iteration / (time.time() - start_time):.2f} msg/s")
            print(f"{'='*60}\n")


def main():
    """Point d'entrée"""
    import sys

    # Configuration par défaut
    device_id = '6b5d6c30-9ab8-11f0-916d-9d77806122a7'  # LGD_250031
    serial_number = 'LGD_250031'

    # Arguments en ligne de commande
    if len(sys.argv) > 1:
        device_id = sys.argv[1]
    if len(sys.argv) > 2:
        serial_number = sys.argv[2]

    print(f"\n📱 Configuration:")
    print(f"   Device ID: {device_id}")
    print(f"   Serial: {serial_number}\n")

    # Créer et lancer simulateur
    try:
        simulator = MQTTLegendAirSimulator(device_id, serial_number)
        simulator.run_simulation(interval=10, duration=None)
    except ValueError as e:
        print(f"\n❌ Erreur de configuration: {e}")
        print(f"\n💡 Assurez-vous que les variables d'environnement sont définies:")
        print(f"   export NEXT_PUBLIC_SUPABASE_URL='your-supabase-url'")
        print(f"   export SUPABASE_SERVICE_ROLE_KEY='your-service-role-key'\n")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Erreur inattendue: {e}\n")
        sys.exit(1)


if __name__ == '__main__':
    main()
