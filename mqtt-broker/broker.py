#!/usr/bin/env python3
"""
Broker MQTT pour appareils Legend'AIR
- Authentification des appareils
- Provisionnement automatique
- Validation et stockage des données
"""

import os
import json
import asyncio
from datetime import datetime
from typing import Optional, Dict, Any
from supabase import create_client, Client
import paho.mqtt.client as mqtt

class LegendAirMQTTBroker:
    def __init__(self):
        # Configuration Supabase
        supabase_url = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
        supabase_key = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

        if not supabase_url or not supabase_key:
            raise ValueError("Variables d'environnement Supabase manquantes")

        self.supabase: Client = create_client(supabase_url, supabase_key)

        # Manufacturer ID par défaut
        self.default_manufacturer_id = 'dc11d359-fb08-49c2-8e18-a023ac55ba63'
        self.default_device_profile_id = '17f51620-4d91-11f0-aeec-095812dd7e78'

        # Cache des appareils connectés
        self.connected_devices = {}

        print("✅ Broker MQTT Legend'AIR initialisé")
        print(f"📊 Supabase: {supabase_url}")

    def check_device_exists(self, serial_number: str) -> Optional[Dict[str, Any]]:
        """
        Vérifie si un appareil existe dans la base de données

        Returns:
            Device data if exists, None otherwise
        """
        try:
            result = self.supabase.table('devices')\
                .select('*')\
                .eq('serial_number', serial_number)\
                .execute()

            if result.data and len(result.data) > 0:
                return result.data[0]
            return None

        except Exception as e:
            print(f"❌ Erreur vérification appareil: {e}")
            return None

    def create_device(self, serial_number: str, device_data: Dict[str, Any]) -> Optional[str]:
        """
        Crée automatiquement un nouvel appareil dans la base

        Args:
            serial_number: Numéro de série de l'appareil
            device_data: Données supplémentaires de l'appareil

        Returns:
            Device ID if created successfully, None otherwise
        """
        try:
            print(f"📝 Création automatique de l'appareil {serial_number}...")

            # Générer un device_id
            import uuid
            device_id = str(uuid.uuid4())

            # Extraire les informations du payload
            model = device_data.get('model', 'Legend\'AIR V1.0')
            firmware_version = device_data.get('firmware_version')

            # Créer l'appareil
            new_device = {
                'id': device_id,
                'serial_number': serial_number,
                'name': serial_number,
                'manufacturer_id': self.default_manufacturer_id,
                'laboratory_id': None,  # Non assigné
                'model': model,
                'type': 'Legend\'AIR_V1.0',
                'device_profile_id': self.default_device_profile_id,
                'status': 'offline',
                'firmware_version': firmware_version,
                'device_data': {
                    'configuration': {'type': 'DEFAULT'},
                    'transportConfiguration': {'type': 'MQTT'}
                },
                'additional_info': {
                    'gateway': False,
                    'auto_provisioned': True,
                    'provisioned_at': datetime.now().isoformat()
                }
            }

            result = self.supabase.table('devices').insert(new_device).execute()

            if result.data:
                print(f"✅ Appareil {serial_number} créé avec ID: {device_id}")

                # Créer un événement de provisionnement
                self.supabase.table('device_lifecycle_events').insert({
                    'device_id': device_id,
                    'event_type': 'PROVISIONED',
                    'event_data': {
                        'method': 'auto_mqtt',
                        'serial_number': serial_number,
                        'model': model
                    }
                }).execute()

                return device_id

            return None

        except Exception as e:
            print(f"❌ Erreur création appareil: {e}")
            return None

    def authenticate_device(self, serial_number: str, device_data: Dict[str, Any] = None) -> tuple[bool, Optional[str]]:
        """
        Authentifie un appareil et le provisionne si nécessaire

        Returns:
            (authenticated: bool, device_id: Optional[str])
        """
        # Vérifier si l'appareil existe
        device = self.check_device_exists(serial_number)

        if device:
            # Appareil existant
            print(f"✅ Appareil {serial_number} authentifié (ID: {device['id']})")
            return True, device['id']
        else:
            # Appareil inconnu - Provisionnement automatique
            print(f"⚠️  Appareil {serial_number} inconnu - Provisionnement automatique...")

            if device_data is None:
                device_data = {}

            device_id = self.create_device(serial_number, device_data)

            if device_id:
                print(f"✅ Appareil {serial_number} provisionné et authentifié")
                return True, device_id
            else:
                print(f"❌ Échec du provisionnement de {serial_number}")
                return False, None

    def handle_device_connection(self, serial_number: str, device_id: str) -> bool:
        """Met à jour le statut de connexion de l'appareil"""
        try:
            now = datetime.now().isoformat()

            # Mettre à jour le statut
            self.supabase.table('devices').update({
                'status': 'online',
                'last_connect_time': now,
                'last_activity_time': now,
                'updated_at': now
            }).eq('id', device_id).execute()

            # Créer événement de connexion
            self.supabase.table('device_lifecycle_events').insert({
                'device_id': device_id,
                'event_type': 'CONNECTED',
                'event_data': {
                    'protocol': 'MQTT',
                    'serial_number': serial_number
                }
            }).execute()

            # Ajouter au cache
            self.connected_devices[serial_number] = {
                'device_id': device_id,
                'connected_at': now
            }

            print(f"🟢 Appareil {serial_number} connecté")
            return True

        except Exception as e:
            print(f"❌ Erreur connexion appareil: {e}")
            return False

    def handle_device_disconnection(self, serial_number: str) -> bool:
        """Met à jour le statut de déconnexion de l'appareil"""
        try:
            if serial_number not in self.connected_devices:
                return False

            device_id = self.connected_devices[serial_number]['device_id']
            now = datetime.now().isoformat()

            # Mettre à jour le statut
            self.supabase.table('devices').update({
                'status': 'offline',
                'last_disconnect_time': now,
                'updated_at': now
            }).eq('id', device_id).execute()

            # Créer événement de déconnexion
            self.supabase.table('device_lifecycle_events').insert({
                'device_id': device_id,
                'event_type': 'DISCONNECTED',
                'event_data': {
                    'protocol': 'MQTT',
                    'serial_number': serial_number
                }
            }).execute()

            # Retirer du cache
            del self.connected_devices[serial_number]

            print(f"🔴 Appareil {serial_number} déconnecté")
            return True

        except Exception as e:
            print(f"❌ Erreur déconnexion appareil: {e}")
            return False

    def handle_telemetry(self, serial_number: str, telemetry_data: Dict[str, Any]) -> bool:
        """Stocke les données de télémétrie"""
        try:
            if serial_number not in self.connected_devices:
                print(f"⚠️  Appareil {serial_number} non connecté")
                return False

            device_id = self.connected_devices[serial_number]['device_id']

            # Préparer les données de télémétrie
            telemetry = {
                'device_id': device_id,
                'ts': telemetry_data.get('ts', int(datetime.now().timestamp() * 1000)),
                'temperature': telemetry_data.get('temperature') or telemetry_data.get('tmp'),
                'humidity': telemetry_data.get('humidity') or telemetry_data.get('hum'),
                'pressure': telemetry_data.get('pressure') or telemetry_data.get('prs'),
                'flow_rate': telemetry_data.get('flow_rate') or telemetry_data.get('flw'),
                'battery_level': telemetry_data.get('battery_level') or telemetry_data.get('bat'),
                'latitude': telemetry_data.get('latitude') or telemetry_data.get('lat'),
                'longitude': telemetry_data.get('longitude') or telemetry_data.get('lon'),
                'air_quality_index': telemetry_data.get('air_quality_index') or telemetry_data.get('aqi'),
                'particle_count': telemetry_data.get('particle_count') or telemetry_data.get('pct')
            }

            # Insérer la télémétrie
            self.supabase.table('device_telemetry').insert(telemetry).execute()

            # Mettre à jour last_seen et location
            updates = {
                'last_seen': datetime.fromtimestamp(telemetry['ts'] / 1000).isoformat(),
                'last_activity_time': datetime.now().isoformat()
            }

            if telemetry['latitude'] and telemetry['longitude']:
                updates['location'] = f"POINT({telemetry['longitude']} {telemetry['latitude']})"

            self.supabase.table('devices').update(updates).eq('id', device_id).execute()

            print(f"📊 Télémétrie reçue de {serial_number}")
            return True

        except Exception as e:
            print(f"❌ Erreur traitement télémétrie: {e}")
            return False

    def on_connect(self, client, userdata, flags, rc):
        """Callback MQTT - Connexion au broker"""
        if rc == 0:
            print("✅ Broker MQTT démarré")
            # S'abonner aux topics
            client.subscribe("v1/devices/+/connect")
            client.subscribe("v1/devices/+/telemetry")
            client.subscribe("v1/devices/+/disconnect")
            print("📡 En écoute sur les topics MQTT...")
        else:
            print(f"❌ Erreur de connexion MQTT: {rc}")

    def on_message(self, client, userdata, msg):
        """Callback MQTT - Réception d'un message"""
        try:
            topic_parts = msg.topic.split('/')

            if len(topic_parts) < 3:
                return

            serial_number = topic_parts[2]
            action = topic_parts[3] if len(topic_parts) > 3 else None

            # Décoder le payload
            payload = {}
            if msg.payload:
                try:
                    payload = json.loads(msg.payload.decode('utf-8'))
                except:
                    pass

            print(f"\n{'='*60}")
            print(f"📨 Message MQTT reçu")
            print(f"   Topic: {msg.topic}")
            print(f"   Appareil: {serial_number}")
            print(f"   Action: {action}")
            print(f"{'='*60}")

            # Gérer selon l'action
            if action == 'connect':
                # Authentifier et provisionner si nécessaire
                authenticated, device_id = self.authenticate_device(serial_number, payload)

                if authenticated and device_id:
                    self.handle_device_connection(serial_number, device_id)
                    # Envoyer ACK
                    client.publish(f"v1/devices/{serial_number}/connect/ack",
                                 json.dumps({'status': 'connected', 'device_id': device_id}))
                else:
                    # Refuser la connexion
                    client.publish(f"v1/devices/{serial_number}/connect/ack",
                                 json.dumps({'status': 'rejected', 'reason': 'authentication_failed'}))

            elif action == 'telemetry':
                # Traiter la télémétrie
                if self.handle_telemetry(serial_number, payload):
                    # ACK optionnel
                    client.publish(f"v1/devices/{serial_number}/telemetry/ack",
                                 json.dumps({'status': 'received'}))

            elif action == 'disconnect':
                # Gérer la déconnexion
                self.handle_device_disconnection(serial_number)

        except Exception as e:
            print(f"❌ Erreur traitement message: {e}")

    def run(self, host: str = "localhost", port: int = 1883):
        """Lance le broker MQTT"""
        client = mqtt.Client()
        client.on_connect = self.on_connect
        client.on_message = self.on_message

        try:
            print(f"\n{'='*60}")
            print(f"🚀 DÉMARRAGE DU BROKER MQTT LEGEND'AIR")
            print(f"{'='*60}")
            print(f"🌐 Host: {host}")
            print(f"🔌 Port: {port}")
            print(f"📊 Supabase: Connecté")
            print(f"🏭 Manufacturer: {self.default_manufacturer_id}")
            print(f"{'='*60}\n")

            client.connect(host, port, 60)
            client.loop_forever()

        except KeyboardInterrupt:
            print(f"\n\n{'='*60}")
            print("⏹️  ARRÊT DU BROKER")
            print(f"{'='*60}")
            print(f"📊 Appareils connectés: {len(self.connected_devices)}")
            print(f"{'='*60}\n")

            # Déconnecter tous les appareils
            for serial in list(self.connected_devices.keys()):
                self.handle_device_disconnection(serial)

            client.disconnect()


def main():
    """Point d'entrée"""
    try:
        broker = LegendAirMQTTBroker()
        broker.run(host="0.0.0.0", port=1883)
    except ValueError as e:
        print(f"\n❌ Erreur de configuration: {e}")
        print(f"\n💡 Assurez-vous que les variables d'environnement sont définies:")
        print(f"   export NEXT_PUBLIC_SUPABASE_URL='your-url'")
        print(f"   export SUPABASE_SERVICE_ROLE_KEY='your-key'\n")
    except Exception as e:
        print(f"\n❌ Erreur: {e}\n")


if __name__ == '__main__':
    main()
