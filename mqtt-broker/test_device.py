#!/usr/bin/env python3
"""
Script de test pour simuler un appareil Legend'AIR se connectant au broker MQTT
Ce script teste l'auto-provisioning en envoyant des données depuis un appareil "test"
"""

import os
import json
import time
import random
from datetime import datetime
import paho.mqtt.client as mqtt

# Configuration MQTT
MQTT_HOST = "localhost"
MQTT_PORT = 1883
DEVICE_SERIAL = "test"  # Numéro de série de l'appareil de test

# Variables globales
connected = False
device_id = None

def on_connect(client, userdata, flags, rc):
    """Callback quand la connexion MQTT est établie"""
    global connected
    if rc == 0:
        print(f"✅ Connecté au broker MQTT")

        # S'abonner aux ACK
        ack_topic = f"v1/devices/{DEVICE_SERIAL}/connect/ack"
        client.subscribe(ack_topic)
        print(f"📡 Abonné à {ack_topic}")

        # Envoyer message de connexion
        connect_topic = f"v1/devices/{DEVICE_SERIAL}/connect"
        connect_payload = {
            "model": "Legend'AIR V1.0",
            "firmware_version": "1.0.0-test"
        }

        print(f"\n{'='*60}")
        print(f"📤 ENVOI DE LA CONNEXION")
        print(f"{'='*60}")
        print(f"Topic: {connect_topic}")
        print(f"Payload: {json.dumps(connect_payload, indent=2)}")
        print(f"{'='*60}\n")

        client.publish(connect_topic, json.dumps(connect_payload))
        connected = True

    else:
        print(f"❌ Erreur de connexion MQTT: {rc}")

def on_message(client, userdata, msg):
    """Callback quand un message MQTT est reçu"""
    global device_id

    print(f"\n{'='*60}")
    print(f"📥 MESSAGE REÇU")
    print(f"{'='*60}")
    print(f"Topic: {msg.topic}")

    try:
        payload = json.loads(msg.payload.decode('utf-8'))
        print(f"Payload: {json.dumps(payload, indent=2)}")

        # Si c'est un ACK de connexion
        if "connect/ack" in msg.topic:
            if payload.get('status') in ['connected', 'authenticated']:
                device_id = payload.get('device_id')
                connected_event.set()  # Marquer comme connecté
                print(f"\n🎉 APPAREIL AUTHENTIFIÉ !")
                print(f"   Device ID: {device_id}")
                print(f"   Serial: {DEVICE_SERIAL}")
                print(f"\n✅ L'appareil devrait maintenant être visible dans CloudCode !")
            elif payload.get('status') == 'rejected':
                print(f"\n❌ CONNEXION REFUSÉE")
                print(f"   Raison: {payload.get('reason')}")

        # Si c'est un ACK de télémétrie
        elif "telemetry/ack" in msg.topic:
            if payload.get('status') == 'received':
                print(f"\n✅ Télémétrie reçue par le broker")

    except Exception as e:
        print(f"Payload (brut): {msg.payload.decode('utf-8')}")
        print(f"Erreur décodage: {e}")

    print(f"{'='*60}\n")

def send_telemetry(client):
    """Envoie des données de télémétrie"""
    if not connected or not device_id:
        print("⚠️  Appareil pas encore connecté, attente...")
        return

    # Générer des données réalistes
    telemetry = {
        "ts": int(time.time() * 1000),
        "tmp": round(20 + random.uniform(-2, 5), 2),
        "hum": round(50 + random.uniform(-10, 10), 2),
        "prs": round(1013 + random.uniform(-5, 5), 2),
        "flw": round(30 + random.uniform(-5, 15), 2),
        "bat": round(100 - (time.time() % 100), 2),
        "lat": 48.8566 + random.uniform(-0.01, 0.01),
        "lon": 2.3522 + random.uniform(-0.01, 0.01),
        "aqi": random.randint(20, 80),
        "pct": random.randint(500, 2000)
    }

    telemetry_topic = f"v1/devices/{DEVICE_SERIAL}/telemetry"

    print(f"\n{'='*60}")
    print(f"📤 ENVOI TÉLÉMÉTRIE")
    print(f"{'='*60}")
    print(f"Topic: {telemetry_topic}")
    print(f"Timestamp: {datetime.fromtimestamp(telemetry['ts']/1000).strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"🌡️  Température: {telemetry['tmp']}°C")
    print(f"💧 Humidité: {telemetry['hum']}%")
    print(f"🌪️  Pression: {telemetry['prs']} hPa")
    print(f"💨 Débit: {telemetry['flw']} L/min")
    print(f"🔋 Batterie: {telemetry['bat']}%")
    print(f"📍 GPS: {telemetry['lat']}, {telemetry['lon']}")
    print(f"🌫️  AQI: {telemetry['aqi']}")
    print(f"⚫ Particules: {telemetry['pct']}")
    print(f"{'='*60}\n")

    client.publish(telemetry_topic, json.dumps(telemetry))

def main():
    """Point d'entrée"""
    print(f"\n{'='*60}")
    print(f"🧪 TEST APPAREIL LEGEND'AIR - AUTO-PROVISIONING")
    print(f"{'='*60}")
    print(f"📱 Appareil: {DEVICE_SERIAL}")
    print(f"🌐 Broker: {MQTT_HOST}:{MQTT_PORT}")
    print(f"{'='*60}\n")

    # Vérifier que le broker est accessible
    print("⏳ Tentative de connexion au broker MQTT...")
    print("   (Assurez-vous que le broker est démarré avec 'npm run dev')\n")

    # Créer le client MQTT
    client = mqtt.Client(client_id=f"{DEVICE_SERIAL}_test")
    client.on_connect = on_connect
    client.on_message = on_message

    try:
        # Se connecter au broker
        client.connect(MQTT_HOST, MQTT_PORT, 60)

        # Démarrer la boucle MQTT dans un thread
        client.loop_start()

        # Attendre la connexion
        time.sleep(2)

        if not connected:
            print("❌ Impossible de se connecter au broker MQTT")
            print("   Vérifiez que le broker est démarré avec 'npm run dev'")
            return

        # Attendre l'authentification
        print("⏳ Attente de l'authentification...")
        time.sleep(3)

        if not device_id:
            print("⚠️  Pas de réponse du broker, vérifiez les logs")
            return

        print("\n🎯 DÉBUT DE L'ENVOI DE TÉLÉMÉTRIE")
        print("   Envoi toutes les 10 secondes")
        print("   Appuyez sur Ctrl+C pour arrêter\n")

        # Envoyer de la télémétrie toutes les 10 secondes
        counter = 0
        while True:
            counter += 1
            print(f"\n📊 Envoi #{counter}")
            send_telemetry(client)
            time.sleep(10)

    except KeyboardInterrupt:
        print(f"\n\n{'='*60}")
        print(f"⏹️  ARRÊT DU TEST")
        print(f"{'='*60}")

        # Envoyer message de déconnexion
        disconnect_topic = f"v1/devices/{DEVICE_SERIAL}/disconnect"
        client.publish(disconnect_topic, json.dumps({"reason": "test_ended"}))
        print(f"📤 Message de déconnexion envoyé")

        time.sleep(1)
        client.loop_stop()
        client.disconnect()

        print(f"\n✅ Test terminé")
        print(f"\n💡 Vérifiez dans CloudCode:")
        print(f"   1. L'appareil 'test' devrait être dans la liste des appareils")
        print(f"   2. Son statut devrait être 'offline' maintenant")
        print(f"   3. Vous devriez voir les données de télémétrie")
        print(f"   4. Dans 'additional_info', 'auto_provisioned' = true\n")

    except Exception as e:
        print(f"\n❌ Erreur: {e}")
        import traceback
        traceback.print_exc()

if __name__ == '__main__':
    main()
