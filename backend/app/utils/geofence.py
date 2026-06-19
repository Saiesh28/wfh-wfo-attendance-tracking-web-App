import math

OFFICE_LAT = 17.456643
OFFICE_LON = 78.423505
OFFICE_RADIUS = 10.0  # 10 meters


def haversine_distance(
        lat1,
        lon1,
        lat2,
        lon2):

    R = 6371000

    lat1 = math.radians(lat1)
    lon1 = math.radians(lon1)

    lat2 = math.radians(lat2)
    lon2 = math.radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat/2)**2
        +
        math.cos(lat1)
        *
        math.cos(lat2)
        *
        math.sin(dlon/2)**2
    )

    c = 2 * math.atan2(
        math.sqrt(a),
        math.sqrt(1-a)
    )

    return R * c


def get_work_mode(
        latitude,
        longitude):

    distance = haversine_distance(
        OFFICE_LAT,
        OFFICE_LON,
        latitude,
        longitude
    )

    if distance <= OFFICE_RADIUS:
        return "WFO"

    return "WFH"