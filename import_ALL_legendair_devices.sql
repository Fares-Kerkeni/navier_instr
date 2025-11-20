-- Import COMPLET des appareils Legend'AIR depuis ThingsBoard
-- Manufacturer ID: dc11d359-fb08-49c2-8e18-a023ac55ba63 (CloudCode Manufacturer)
-- Tous les appareils sont NON ASSIGNÉS (laboratory_id = NULL)

-- ==========================================
-- Créer le profil d'appareil Legend'AIR
-- ==========================================

INSERT INTO device_profiles (
    id,
    name,
    type,
    description,
    is_default,
    transport_type,
    profile_data,
    created_at
) VALUES (
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'Legend''AIR V1.0',
    'SAMPLING_DEVICE',
    'Profil pour appareils Legend''AIR V1.0 d''échantillonnage d''air conforme NF X 43-050',
    FALSE,
    'MQTT',
    '{
        "configuration": {
            "type": "DEFAULT",
            "transportConfiguration": {
                "type": "MQTT",
                "deviceAttributesTopic": "v1/devices/me/attributes",
                "deviceTelemetryTopic": "v1/devices/me/telemetry"
            }
        }
    }'::jsonb,
    NOW()
) ON CONFLICT (name) DO NOTHING;

-- ==========================================
-- Importer TOUS les appareils Legend'AIR
-- ==========================================


-- Device 1/133: LGD_250031
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6b5d6c30-9ab8-11f0-916d-9d77806122a7',
    'LGD_250031',
    'LGD_250031',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_021',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758877731443 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 2/133: LGD_250121
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e7ee0c20-ba46-11f0-916d-9d77806122a7',
    'LGD_250121',
    'LGD_250121',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-438',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762347415010 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 3/133: Ankit Test Device
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8707ef00-58be-11f0-aeec-095812dd7e78',
    'Ankit Test Device',
    'Ankit Test Device',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    NULL,
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1751623578096 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 4/133: LGD_250029
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '9d8377c0-9af1-11f0-916d-9d77806122a7',
    'LGD_250029',
    'LGD_250029',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_019',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758902296892 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 5/133: LGD_250021
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '46f0b2b0-9aab-11f0-916d-9d77806122a7',
    'LGD_250021',
    'LGD_250021',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_011',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758872086875 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 6/133: LGD_250022
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '9a314ce0-9aac-11f0-916d-9d77806122a7',
    'LGD_250022',
    'LGD_250022',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_012',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758872656046 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 7/133: LGD_250089
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '809472c0-9157-11f0-916d-9d77806122a7',
    'LGD_250089',
    'LGD_250089',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-417',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846545388 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 8/133: LGD_250003
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6c790d90-630e-11f0-aeec-095812dd7e78',
    'LGD_250003',
    'LGD_250003',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-538',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757404905 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 9/133: LGD_250040
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '35ddad80-8998-11f0-916d-9d77806122a7',
    'LGD_250040',
    'LGD_250040',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'Label_029',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1756994728024 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 10/133: LGD_250116
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ee8befa0-af53-11f0-916d-9d77806122a7',
    'LGD_250116',
    'LGD_250116',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-501',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761143546778 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 11/133: LGD_250080
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ca3d0d80-ae79-11f0-916d-9d77806122a7',
    'LGD_250080',
    'LGD_250080',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-515',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761049855576 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 12/133: LGD_Test
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'd4a9fd50-623e-11f0-aeec-095812dd7e78',
    'LGD_Test',
    'LGD_Test',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    NULL,
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":"testing purpose"}'::jsonb,
    to_timestamp(1752668244389 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 13/133: LGD_250107
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '90336bd0-ae6e-11f0-916d-9d77806122a7',
    'LGD_250107',
    'LGD_250107',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-389',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761045033741 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 14/133: LGD_250010
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '77846530-630f-11f0-aeec-095812dd7e78',
    'LGD_250010',
    'LGD_250010',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-535',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757852931 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 15/133: LGD_250007
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '36924420-630f-11f0-aeec-095812dd7e78',
    'LGD_250007',
    'LGD_250007',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-542',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757743970 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 16/133: LGD_250009
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5f945020-630f-11f0-aeec-095812dd7e78',
    'LGD_250009',
    'LGD_250009',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-534',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757812770 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 17/133: LGD_250129
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5d277780-bbf3-11f0-916d-9d77806122a7',
    'LGD_250129',
    'LGD_250129',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-406',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762531436280 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 18/133: LGD_250006
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '21d87ae0-630f-11f0-aeec-095812dd7e78',
    'LGD_250006',
    'LGD_250006',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-541',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757709198 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 19/133: LGD_250005
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e63bdc20-630e-11f0-aeec-095812dd7e78',
    'LGD_250005',
    'LGD_250005',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-540',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757609186 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 20/133: LGD_250004
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a6c33bb0-630e-11f0-aeec-095812dd7e78',
    'LGD_250004',
    'LGD_250004',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-539',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757502699 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 21/133: LGD_250023
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '3f8e9020-9aae-11f0-916d-9d77806122a7',
    'LGD_250023',
    'LGD_250023',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_013',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758873362978 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 22/133: LGD_250032
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '1b849140-9abb-11f0-916d-9d77806122a7',
    'LGD_250032',
    'LGD_250032',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_022',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758878885972 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 23/133: LGD_250033
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6027de00-9abc-11f0-916d-9d77806122a7',
    'LGD_250033',
    'LGD_250033',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_023',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758879430624 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 24/133: Ankit-test-device
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'd0e84bf0-6945-11f0-aeec-095812dd7e78',
    'Ankit-test-device',
    'Ankit-test-device',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'test-device',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1753440902703 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 25/133: LGD_250110
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e1c09330-ae7b-11f0-916d-9d77806122a7',
    'LGD_250110',
    'LGD_250110',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-521',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761050754019 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 26/133: LGD_250100
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f6217d70-a5bc-11f0-916d-9d77806122a7',
    'LGD_250100',
    'LGD_250100',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-403',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760089145031 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 27/133: LGD_250122
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8bcd4570-ba49-11f0-916d-9d77806122a7',
    'LGD_250122',
    'LGD_250122',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-487',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762348548935 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 28/133: LGD_250082
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e5d3ef00-ae6f-11f0-916d-9d77806122a7',
    'LGD_250082',
    'LGD_250082',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-458',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761045606896 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 29/133: LGD_250008
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ad749990-8280-11f0-a0ca-270e20235ab6',
    'LGD_250008',
    'LGD_250008',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-533',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1756214962601 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 30/133: LGD_250041
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5a99e9c0-89a9-11f0-916d-9d77806122a7',
    'LGD_250041',
    'LGD_250041',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-452',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757002091100 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 31/133: LGD_250058
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ecab7890-8d61-11f0-916d-9d77806122a7',
    'LGD_250058',
    'LGD_250058',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-533b',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757411217049 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 32/133: LGD_250044
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f4a83510-8cbc-11f0-916d-9d77806122a7',
    'LGD_250044',
    'LGD_250044',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM_044',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757340363489 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 33/133: LGD_250043
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '350083f0-8cb9-11f0-916d-9d77806122a7',
    'LGD_250043',
    'LGD_250043',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM_443',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757338753455 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 34/133: LGD_250093
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '9bdaa180-a5ac-11f0-916d-9d77806122a7',
    'LGD_250093',
    'LGD_250093',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-451',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760082121624 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 35/133: LGD_250046
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '08ff2920-8d52-11f0-916d-9d77806122a7',
    'LGD_250046',
    'LGD_250046',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-396',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757404392626 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 36/133: LGD_250047
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a5364f80-8d52-11f0-916d-9d77806122a7',
    'LGD_250047',
    'LGD_250047',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-411',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757404654712 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 37/133: LGD_250048
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '578293f0-8d54-11f0-916d-9d77806122a7',
    'LGD_250048',
    'LGD_250048',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-463',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757405383343 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 38/133: LGD_250049
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f8407af0-8d54-11f0-916d-9d77806122a7',
    'LGD_250049',
    'LGD_250049',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM_440',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757405653023 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 39/133: LGD_250050
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'c0552ef0-8d55-11f0-916d-9d77806122a7',
    'LGD_250050',
    'LGD_250050',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-408',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757405988703 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 40/133: LGD_250051
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a20b0360-8d56-11f0-916d-9d77806122a7',
    'LGD_250051',
    'LGD_250051',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-387',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757406367382 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 41/133: LGD_250060
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '07962140-8d68-11f0-916d-9d77806122a7',
    'LGD_250060',
    'LGD_250060',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-420',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757413839188 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 42/133: LGD_250062
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'bff61f30-8d7a-11f0-916d-9d77806122a7',
    'LGD_250062',
    'LGD_250062',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-388',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757421879459 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 43/133: LGD_250061
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e2802710-8d68-11f0-916d-9d77806122a7',
    'LGD_250061',
    'LGD_250061',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-415',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757414206465 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 44/133: LGD_250001
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '93d83bd0-630a-11f0-aeec-095812dd7e78',
    'LGD_250001',
    'LGD_250001',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM_536',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752755752973 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 45/133: LGD_250055
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f9e191b0-8d5d-11f0-916d-9d77806122a7',
    'LGD_250055',
    'LGD_250055',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-413',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757409521227 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 46/133: LGD_250057
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '3fee8b20-8d60-11f0-916d-9d77806122a7',
    'LGD_250057',
    'LGD_250057',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-483',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757410497746 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 47/133: LGD_250056
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ae2f19d0-8d5e-11f0-916d-9d77806122a7',
    'LGD_250056',
    'LGD_250056',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-457',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757409823725 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 48/133: LGD_250054
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8ba74bf0-8d5c-11f0-916d-9d77806122a7',
    'LGD_250054',
    'LGD_250054',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-386',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757408906799 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 49/133: LGD_250053
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '986bcca0-8d5a-11f0-916d-9d77806122a7',
    'LGD_250053',
    'LGD_250053',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-385',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757408069226 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 50/133: LGD_250052
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '0e7cbe20-8d58-11f0-916d-9d77806122a7',
    'LGD_250052',
    'LGD_250052',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-393',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757406978818 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 51/133: LGD_250042
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '44b403b0-8cb6-11f0-916d-9d77806122a7',
    'LGD_250042',
    'LGD_250042',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM_445',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757337491307 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 52/133: LGD_250002
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'b7c2be60-8d87-11f0-916d-9d77806122a7',
    'LGD_250002',
    'LGD_250002',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-536',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757427449158 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 53/133: LGD_250064
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '53dc2450-8e1c-11f0-916d-9d77806122a7',
    'LGD_250064',
    'LGD_250064',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-517',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757491276565 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 54/133: LGD_250067
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6e40e510-8e2b-11f0-916d-9d77806122a7',
    'LGD_250067',
    'LGD_250067',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-383b?',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757497763297 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 55/133: LGD_250066
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '2a6a8540-8e2a-11f0-916d-9d77806122a7',
    'LGD_250066',
    'LGD_250066',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-522',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757497219988 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 56/133: LGD_250011
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '457f23c0-9a1b-11f0-916d-9d77806122a7',
    'LGD_250011',
    'LGD_250011',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_001',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758810236924 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 57/133: LGD_250012
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f120ab90-9a1b-11f0-916d-9d77806122a7',
    'LGD_250012',
    'LGD_250012',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_002',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758810524873 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 58/133: LGD_250019
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '59579ea0-9a24-11f0-916d-9d77806122a7',
    'LGD_250019',
    'LGD_250019',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_009',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758814135690 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 59/133: LGD_250024
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '4c683f20-9aaf-11f0-916d-9d77806122a7',
    'LGD_250024',
    'LGD_250024',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_014',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758873814034 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 60/133: LGD_250034
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8effca70-9abd-11f0-916d-9d77806122a7',
    'LGD_250034',
    'LGD_250034',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_024',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758879938711 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 61/133: LGD_250108
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6fa32400-ae73-11f0-916d-9d77806122a7',
    'LGD_250108',
    'LGD_250108',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-492',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761047126592 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 62/133: LGD_250059
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a8cfc8a0-ae7d-11f0-916d-9d77806122a7',
    'LGD_250059',
    'LGD_250059',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-383',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761051517482 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 63/133: LGD_250119
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '10675bc0-ba29-11f0-916d-9d77806122a7',
    'LGD_250119',
    'LGD_250119',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-402',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762334598012 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 64/133: LGD_250101
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5c88c850-a5bf-11f0-916d-9d77806122a7',
    'LGD_250101',
    'LGD_250101',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-460',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760090175829 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 65/133: LGD_250090
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '11504c30-9158-11f0-916d-9d77806122a7',
    'LGD_250090',
    'LGD_250090',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-399',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846788211 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 66/133: LGD_250117
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'b1c8f3e0-b004-11f0-916d-9d77806122a7',
    'LGD_250117',
    'LGD_250117',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-495',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761219465758 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 67/133: LGD_250068
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '36847bd0-8e2d-11f0-916d-9d77806122a7',
    'LGD_250068',
    'LGD_250068',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-390',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757498528781 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 68/133: LGD_250071
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '22a760a0-8f22-11f0-916d-9d77806122a7',
    'LGD_250071',
    'LGD_250071',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-537',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757603722154 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 69/133: LGD_250013
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '48132a30-9a1d-11f0-916d-9d77806122a7',
    'LGD_250013',
    'LGD_250013',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_003',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758811100243 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 70/133: LGD_250020
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '59b7fc30-9a26-11f0-916d-9d77806122a7',
    'LGD_250020',
    'LGD_250020',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_010',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758814995315 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 71/133: LGD_250025
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '7bf3c420-9ab0-11f0-916d-9d77806122a7',
    'LGD_250025',
    'LGD_250025',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_015',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758874323298 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 72/133: LGD_250035
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'abc5dc20-9abe-11f0-916d-9d77806122a7',
    'LGD_250035',
    'LGD_250035',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_025',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758880416482 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 73/133: LGD_250123
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'f2ab4d10-baf2-11f0-916d-9d77806122a7',
    'LGD_250123',
    'LGD_250123',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-529',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762421306465 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 74/133: LGD_250072
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a10a3940-9148-11f0-916d-9d77806122a7',
    'LGD_250072',
    'LGD_250072',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-510',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757840157396 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 75/133: LGD_250111
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'fcd32780-ae87-11f0-916d-9d77806122a7',
    'LGD_250111',
    'LGD_250111',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-432',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761055953400 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 76/133: LGD_250102
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '34533ea0-a5c0-11f0-916d-9d77806122a7',
    'LGD_250102',
    'LGD_250102',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-503',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760090537866 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 77/133: LGD_250091
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '87c30560-9158-11f0-916d-9d77806122a7',
    'LGD_250091',
    'LGD_250091',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-516',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846986934 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 78/133: LGD_250069b
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'd59e5a50-8e2e-11f0-916d-9d77806122a7',
    'LGD_250069b',
    'LGD_250069b',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-389b',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757499225205 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 79/133: LGD_250063
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '2b05d420-b006-11f0-916d-9d77806122a7',
    'LGD_250063',
    'LGD_250063',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-541b',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761220098658 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 80/133: LGD_250045
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'cc5683a0-ba2a-11f0-916d-9d77806122a7',
    'LGD_250045',
    'LGD_250045',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-479',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762335342810 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 81/133: LGD_250073
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '2c7ee840-9149-11f0-916d-9d77806122a7',
    'LGD_250073',
    'LGD_250073',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-530',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757840391364 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 82/133: LGD_250014
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '41931520-9a1e-11f0-916d-9d77806122a7',
    'LGD_250014',
    'LGD_250014',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_004',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758811518834 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 83/133: LGD_250026
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '4faee1d0-9ab3-11f0-916d-9d77806122a7',
    'LGD_250026',
    'LGD_250026',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_016',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758875537517 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 84/133: LGD_250036
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '661727f0-9abf-11f0-916d-9d77806122a7',
    'LGD_250036',
    'LGD_250036',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_026',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758880729071 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 85/133: LGD_250112
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '20860f00-af26-11f0-916d-9d77806122a7',
    'LGD_250112',
    'LGD_250112',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-475',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761123873776 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 86/133: LGD_250124
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6cc769c0-baf4-11f0-916d-9d77806122a7',
    'LGD_250124',
    'LGD_250124',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-407',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762421940828 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 87/133: LGD_250094
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '901c5e80-a5b4-11f0-916d-9d77806122a7',
    'LGD_250094',
    'LGD_250094',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-523',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760085537896 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 88/133: LGD_250118
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '08b52890-b014-11f0-916d-9d77806122a7',
    'LGD_250118',
    'LGD_250118',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-401',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761226054041 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 89/133: LGD_250092
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '05a6a6d0-9159-11f0-916d-9d77806122a7',
    'LGD_250092',
    'LGD_250092',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-423',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757847198141 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 90/133: LGD_250103
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'b0497280-a5c1-11f0-916d-9d77806122a7',
    'LGD_250103',
    'LGD_250103',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-390',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760091175336 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 91/133: LGD_250109
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '3fb46900-ae75-11f0-916d-9d77806122a7',
    'LGD_250109',
    'LGD_250109',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-429',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761047905168 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 92/133: LGD_250078
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '129000c0-ba2c-11f0-916d-9d77806122a7',
    'LGD_250078',
    'LGD_250078',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-531',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762335890124 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 93/133: LGD_250074
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '036f8e70-914c-11f0-916d-9d77806122a7',
    'LGD_250074',
    'LGD_250074',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-439',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757841610967 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 94/133: LGD_250120
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'bb382740-ba43-11f0-916d-9d77806122a7',
    'LGD_250120',
    'LGD_250120',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-468',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762346051508 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 95/133: LGD_250015
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a85c2480-9a1f-11f0-916d-9d77806122a7',
    'LGD_250015',
    'LGD_250015',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_005',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758812120776 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 96/133: LGD_250027
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'c07f89e0-9ab4-11f0-916d-9d77806122a7',
    'LGD_250027',
    'LGD_250027',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_017',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758876156286 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 97/133: LGD_250037
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5fc63930-9ac0-11f0-916d-9d77806122a7',
    'LGD_250037',
    'LGD_250037',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_027',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758881147971 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 98/133: LGD_250113
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6cce9a70-af27-11f0-916d-9d77806122a7',
    'LGD_250113',
    'LGD_250113',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-391',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761124431255 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 99/133: LGD_250095
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '088876b0-a5b5-11f0-916d-9d77806122a7',
    'LGD_250095',
    'LGD_250095',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-480',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760085739931 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 100/133: LGD_250104
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '663c77d0-a5c3-11f0-916d-9d77806122a7',
    'LGD_250104',
    'LGD_250104',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-481',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760091910093 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 101/133: ankit_test_device
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'a220b970-9455-11f0-916d-9d77806122a7',
    'ankit_test_device',
    'ankit_test_device',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'test_device',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758175596167 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 102/133: LGD_250084
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '3bc86c50-ae76-11f0-916d-9d77806122a7',
    'LGD_250084',
    'LGD_250084',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-392',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761048328085 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 103/133: LGD_250125
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '0fd86680-bb0b-11f0-916d-9d77806122a7',
    'LGD_250125',
    'LGD_250125',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-385b',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762431663336 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 104/133: LGD_250028
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '75f676d0-9ab5-11f0-916d-9d77806122a7',
    'LGD_250028',
    'LGD_250028',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_018',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758876460733 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 105/133: LGD_250038
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '28d838f0-9ac1-11f0-916d-9d77806122a7',
    'LGD_250038',
    'LGD_250038',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_028',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758881485311 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 106/133: Simulator
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8d117a20-97ab-11f0-916d-9d77806122a7',
    'Simulator',
    'Simulator',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    NULL,
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758542351042 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 107/133: LGD_250096
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'b6877680-a5b5-11f0-916d-9d77806122a7',
    'LGD_250096',
    'LGD_250096',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-506',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760086031848 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 108/133: LGD_250070
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6eb9fd70-af2c-11f0-916d-9d77806122a7',
    'LGD_250070',
    'LGD_250070',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-384',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761126581959 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 109/133: LGD_250126
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '85a9c5d0-bbeb-11f0-916d-9d77806122a7',
    'LGD_250126',
    'LGD_250126',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-421',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762528068269 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 110/133: LGD_250105
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '1765d430-a5d2-11f0-916d-9d77806122a7',
    'LGD_250105',
    'LGD_250105',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-416',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760098220275 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 111/133: LGD_250075
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6bddc250-914d-11f0-916d-9d77806122a7',
    'LGD_250075',
    'LGD_250075',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-508',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757842215669 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 112/133: LGD_250017
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e3b5d160-9a20-11f0-916d-9d77806122a7',
    'LGD_250017',
    'LGD_250017',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_007',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758812649846 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 113/133: LGD_250076
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '3f6e8690-914e-11f0-916d-9d77806122a7',
    'LGD_250076',
    'LGD_250076',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-405',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757842570617 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 114/133: LGD_250077
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e7ad0d40-914e-11f0-916d-9d77806122a7',
    'LGD_250077',
    'LGD_250077',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-476',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757842852884 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 115/133: LGD_250079
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '7f065ce0-9150-11f0-916d-9d77806122a7',
    'LGD_250079',
    'LGD_250079',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-434',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757843536302 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 116/133: LGD_250097
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '7981dc70-a5b6-11f0-916d-9d77806122a7',
    'LGD_250097',
    'LGD_250097',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-474',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760086358967 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 117/133: LGD_250114
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '11712920-af3d-11f0-916d-9d77806122a7',
    'LGD_250114',
    'LGD_250114',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-409',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761133726898 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 118/133: LGD_250081
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'ad9cd380-9151-11f0-916d-9d77806122a7',
    'LGD_250081',
    'LGD_250081',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-528',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757844043960 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 119/133: LGD_250127
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '17dcf5a0-bbef-11f0-916d-9d77806122a7',
    'LGD_250127',
    'LGD_250127',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-491',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762529602042 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 120/133: LGD_250083
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '28cd6d70-9153-11f0-916d-9d77806122a7',
    'LGD_250083',
    'LGD_250083',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-489',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757844680135 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 121/133: LGD_250106
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '9d4a1260-a5e0-11f0-916d-9d77806122a7',
    'LGD_250106',
    'LGD_250106',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-478',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760104457862 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 122/133: LGD_250018
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'cb0005e0-9a21-11f0-916d-9d77806122a7',
    'LGD_250018',
    'LGD_250018',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_008',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758813037886 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 123/133: LGD_250085
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '94af1d30-9154-11f0-916d-9d77806122a7',
    'LGD_250085',
    'LGD_250085',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-466',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757845290627 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 124/133: LGD_250030
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e59e2f40-9ab6-11f0-916d-9d77806122a7',
    'LGD_250030',
    'LGD_250030',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_020',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758877077556 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 125/133: LGD_250086
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'e57a98b0-9155-11f0-916d-9d77806122a7',
    'LGD_250086',
    'LGD_250086',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-414',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757845855675 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 126/133: LGD_250065
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '2aab04b0-ae6b-11f0-916d-9d77806122a7',
    'LGD_250065',
    'LGD_250065',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-404',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761043574907 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 127/133: LGD_250087
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '6ba696a0-9156-11f0-916d-9d77806122a7',
    'LGD_250087',
    'LGD_250087',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-427',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846080778 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 128/133: LGD_250016
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '4db03ff0-9ae5-11f0-916d-9d77806122a7',
    'LGD_250016',
    'LGD_250016',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_006',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758897009007 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 129/133: LGD_250115
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '103d5ee0-af4f-11f0-916d-9d77806122a7',
    'LGD_250115',
    'LGD_250115',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-384b',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761141455822 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 130/133: LGD_250098
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'c81ff0a0-a5b7-11f0-916d-9d77806122a7',
    'LGD_250098',
    'LGD_250098',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-430',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760086920362 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 131/133: LGD_250128
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'd9734cd0-bbf1-11f0-916d-9d77806122a7',
    'LGD_250128',
    'LGD_250128',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-395',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762530785821 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 132/133: LGD_250099
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '5e9b31c0-a5b8-11f0-916d-9d77806122a7',
    'LGD_250099',
    'LGD_250099',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-444',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1760087172828 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- Device 133/133: LGD_250088
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '01aa0fb0-9157-11f0-916d-9d77806122a7',
    'LGD_250088',
    'LGD_250088',
    'dc11d359-fb08-49c2-8e18-a023ac55ba63',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-527',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846332459 / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();

-- ==========================================
-- Vérification finale
-- ==========================================

SELECT
    COUNT(*) as total_devices,
    COUNT(*) FILTER (WHERE laboratory_id IS NULL) as unassigned_devices,
    COUNT(*) FILTER (WHERE laboratory_id IS NOT NULL) as assigned_devices
FROM devices
WHERE manufacturer_id = 'dc11d359-fb08-49c2-8e18-a023ac55ba63';
