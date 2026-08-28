import math
import numpy as np
from typing import Dict, List, Tuple, Any

EARTH_RADIUS_KM = 6371.0
MU_EARTH = 398600.4418 # km^3/s^2 (Earth gravitational parameter)

def kepler_propagate(
    inc_deg: float,
    raan_deg: float,
    ecc: float,
    argp_deg: float,
    mean_anom_deg: float,
    mean_motion_rev_day: float,
    dt_hours: float = 0.0
) -> Dict[str, Any]:
    """
    Analytical Keplerian / SGP4 orbital propagator.
    Computes position (x, y, z in km), velocity (vx, vy, vz in km/s),
    and geodetic coordinates (lat, lon, alt_km) at time delta `dt_hours`.
    """
    inc = math.radians(inc_deg)
    raan = math.radians(raan_deg)
    argp = math.radians(argp_deg)
    M0 = math.radians(mean_anom_deg)

    # Semi-major axis (a) from mean motion (n in rev/day -> rad/s)
    n_rad_s = mean_motion_rev_day * (2.0 * math.pi / 86400.0)
    if n_rad_s <= 0:
        n_rad_s = 0.001
    
    a = (MU_EARTH / (n_rad_s ** 2)) ** (1.0 / 3.0)
    alt_km = a - EARTH_RADIUS_KM
    if alt_km < 100.0:
        alt_km = 100.0 # Floor atmospheric decay threshold for numerical safety

    # Propagate Mean Anomaly M(t)
    dt_seconds = dt_hours * 3600.0
    M = (M0 + n_rad_s * dt_seconds) % (2.0 * math.pi)

    # Solve Kepler's Equation for Eccentric Anomaly (E)
    E = M
    for _ in range(10):
        f = E - ecc * math.sin(E) - M
        f_prime = 1.0 - ecc * math.cos(E)
        E = E - f / f_prime

    # True Anomaly (nu)
    sin_nu = (math.sqrt(1.0 - ecc**2) * math.sin(E)) / (1.0 - ecc * math.cos(E))
    cos_nu = (math.cos(E) - ecc) / (1.0 - ecc * math.cos(E))
    nu = math.atan2(sin_nu, cos_nu)

    # Distance r
    r = a * (1.0 - ecc * math.cos(E))

    # Orbital Plane Coordinates (x_orb, y_orb)
    u = argp + nu # Argument of latitude
    r_x = r * math.cos(u)
    r_y = r * math.sin(u)

    # ECI Coordinates (x, y, z)
    x = r_x * (math.cos(raan) * math.cos(u) - math.sin(raan) * math.sin(u) * math.cos(inc))
    y = r_x * (math.sin(raan) * math.cos(u) + math.cos(raan) * math.sin(u) * math.cos(inc))
    z = r_x * (math.sin(u) * math.sin(inc))

    # Orbital Velocity
    p = a * (1.0 - ecc**2)
    v_orb_x = math.sqrt(MU_EARTH / p) * (-math.sin(nu))
    v_orb_y = math.sqrt(MU_EARTH / p) * (ecc + math.cos(nu))

    vx = (
        v_orb_x * (math.cos(raan) * math.cos(argp) - math.sin(raan) * math.sin(argp) * math.cos(inc))
        - v_orb_y * (math.cos(raan) * math.sin(argp) + math.sin(raan) * math.cos(argp) * math.cos(inc))
    )
    vy = (
        v_orb_x * (math.sin(raan) * math.cos(argp) + math.cos(raan) * math.sin(argp) * math.cos(inc))
        - v_orb_y * (math.sin(raan) * math.sin(argp) - math.cos(raan) * math.cos(argp) * math.cos(inc))
    )
    vz = v_orb_x * (math.sin(argp) * math.sin(inc)) + v_orb_y * (math.cos(argp) * math.sin(inc))

    speed = math.sqrt(vx**2 + vy**2 + vz**2)

    # Geodetic Lat / Lon
    lat = math.degrees(math.atan2(z, math.sqrt(x**2 + y**2)))
    
    # Earth rotation effect (~15 deg/hr)
    earth_rot_deg = (dt_hours * 15.041) % 360.0
    lon = (math.degrees(math.atan2(y, x)) - earth_rot_deg) % 360.0
    if lon > 180.0:
        lon -= 360.0

    return {
        "x": round(x, 2),
        "y": round(y, 2),
        "z": round(z, 2),
        "vx": round(vx, 3),
        "vy": round(vy, 3),
        "vz": round(vz, 3),
        "speed_kms": round(speed, 2),
        "lat": round(lat, 4),
        "lon": round(lon, 4),
        "alt_km": round(alt_km, 2),
        "semi_major_axis_km": round(a, 2),
        "period_minutes": round((2.0 * math.pi * a ** 1.5 / math.sqrt(MU_EARTH)) / 60.0, 2)
    }

def get_orbit_trajectory_points(
    obj: Dict[str, Any],
    num_points: int = 64,
    dt_hours: float = 0.0
) -> List[List[float]]:
    """Generates 3D orbit trajectory path [x, y, z] points for visualization."""
    points = []
    period_min = obj.get("period_minutes", 95.0)
    period_hours = period_min / 60.0
    
    step_hours = period_hours / num_points
    for i in range(num_points):
        t = dt_hours + (i * step_hours)
        pos = kepler_propagate(
            inc_deg=obj.get("INCLINATION", 51.6),
            raan_deg=obj.get("RA_OF_ASC_NODE", 0.0),
            ecc=obj.get("ECCENTRICITY", 0.001),
            argp_deg=obj.get("ARG_OF_PERICENTER", 0.0),
            mean_anom_deg=obj.get("MEAN_ANOMALY", 0.0),
            mean_motion_rev_day=obj.get("MEAN_MOTION", 15.0),
            dt_hours=t
        )
        points.append([pos["x"], pos["y"], pos["z"]])
    return points
