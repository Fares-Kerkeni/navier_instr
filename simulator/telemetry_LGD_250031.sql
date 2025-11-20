
-- Télémétrie pour LGD_250031
INSERT INTO device_telemetry (
    device_id, ts, temperature, humidity, pressure, flow_rate,
    battery_level, latitude, longitude, air_quality_index, particle_count
) VALUES (
    '6b5d6c30-9ab8-11f0-916d-9d77806122a7',
    1763128017899,
    22.2,
    43.13,
    1012.3,
    27.71,
    99.98,
    48.8566181,
    2.3521429,
    397,
    2079
);


-- Mise à jour du statut de l'appareil
UPDATE devices SET
    status = 'online',
    last_seen = to_timestamp(1763128017899 / 1000),
    location = ST_SetSRID(ST_MakePoint(2.3521429, 48.8566181), 4326),
    updated_at = NOW()
WHERE id = '6b5d6c30-9ab8-11f0-916d-9d77806122a7';
