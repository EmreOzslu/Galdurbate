#!/usr/bin/env python3
"""Gold scene triage against actual Chromium/GLB traces, not simulated physics."""
import json
import math
from pathlib import Path
import sys

def angle(raw):
    return math.atan2(math.sin(raw), math.cos(raw))

def contact_slip(data):
    slips = [math.hypot(a["foot"][0]-b["foot"][0], a["foot"][2]-b["foot"][2])*1000
             for prev, here in zip(data, data[1:]) for a, b in zip(prev["feet"] or [], here["feet"] or [])
             if a["stance"] and b["stance"] and a["planted"] == b["planted"]]
    return round(max(slips, default=0), 3)

def move(data):
    visible = [i for i, row in enumerate(data) if row["footPhase"]=="walk"]
    lo, hi = min(visible), max(visible)
    # 16 visible animation samples for launch; 16 before through 21 after terminal stop.
    return {"walk_frames": len(visible), "capture": data[lo]["source"],
            "launch_planted_XZ_mm": contact_slip(data[lo:lo+16]),
            "brake_settle_planted_XZ_mm": contact_slip(data[max(lo,hi-15):hi+22]),
            "end_position_m": [round(x,5) for x in data[-1]["position"]]}

def ramp(data):
    base=move(data)
    contact, swing, knees = [], [], []
    for i, row in enumerate(data):
        for n, (f,(x,y,z),kn) in enumerate(zip(row["feet"] or [], row["actualFeet"], row["knee"])):
            if not (4.26 < x < 6.02 and abs(z - 10.27) < .49):
                continue
            e=(y-(.135+(x-4.12)*.2+.104))*1000
            item={"mm":round(e,3),"frame":i,"leg":"LR"[n],"phase":row["footPhase"]}
            if f["stance"]:
                contact.append(item)
                knees.append(math.degrees(kn))
            else:
                swing.append(item)
    knees.sort()
    return dict(base,support_min=min(contact,key=lambda t:t["mm"]),
                support_max=max(contact,key=lambda t:t["mm"]),
                swing_min=min(swing,key=lambda t:t["mm"]),
                knee_min_deg=round(knees[0],2),knee_p05_deg=round(knees[int(len(knees)*.05)],2))

def turn(data, before):
    target, prev = data[0]["course"], before[-1]["heading"]
    first_error, errors = abs(angle(target-prev)), []
    for row in data:
        err=abs(angle(target-row["heading"]))
        errors.append(err)
    return {"first_frame_error_decreases": errors[0] < first_error,
            "first_walk_frame": next(i+1 for i,row in enumerate(data) if row["footPhase"]=="walk"),
            "initial_deg": round(math.degrees(first_error),2),
            "max_deg":round(math.degrees(max(errors)),2)}

def clips(data,key):
    ids={v[key]["id"] for v in data if v[key] and v[key].get("kind")=="conversation" and v[key].get("id") and v[key].get("amount",0)>.024}
    return sorted(ids)

def load(path):
    a=json.loads(Path(path).read_text())
    talk=(a["miraTalkFirst"],a["miraTalkSecond"])
    report={
        "flat_walk":move(a["walkA"]),
        "short_step":move(a["shortWalk"]),
        "turn":turn(a["retarget"],a["leftBefore"]),
        "close_talk":{"entries": [q[0]["mode"] for q in talk],
                     "camera_fov_degrees": [q[-1]["camera"]["fov"] for q in talk],
                     "scout_real_capture_ids": [clips(q,"mocap") for q in talk],
                     "mira_real_capture_ids": [clips(q,"miraMocap") for q in talk],
                     "mira_idle_after": [a[k][-1]["rest"]["mira"]["pose"] for k in ("afterFirst","afterSecond")]},
        "ramp_stop":ramp(a["rampArrive"]),
        "ramp_restart":ramp(a["rampRestart"]),
        "browser_errors":a["errors"],
    }
    return report

def checks(old,new):
    p=new["flat_walk"]; r=new["ramp_stop"]; upper=new["ramp_restart"]
    b_contact=lambda report, trial, status: report[trial][status]["mm"]
    return {
        "same_walk_capture":p["capture"]==old["flat_walk"]["capture"]=="113_25",
        "same_waypoints":all(old[k]["end_position_m"]==new[k]["end_position_m"]
                             for k in ("flat_walk","short_step","ramp_stop","ramp_restart")),
        "retarget_handles_first_frame":new["turn"]["first_frame_error_decreases"] and new["turn"]["first_walk_frame"]==old["turn"]["first_walk_frame"],
        "same_dialogue_play_and_camera":new["close_talk"]==old["close_talk"],
        "flat_stop_under_5mm":p["brake_settle_planted_XZ_mm"]<5,
        "flat_launch_under_5mm":p["launch_planted_XZ_mm"]<5,
        "ramp_arrival_loaded_within_15mm": abs(r["support_min"]["mm"])<=15 and r["support_max"]["mm"]<=15,
        "ramp_arrival_swing_no_new_penetration":b_contact(new,"ramp_stop","swing_min")>=b_contact(old,"ramp_stop","swing_min")-2,
        "ramp_restart_loaded_within_15mm": abs(upper["support_min"]["mm"])<=15 and upper["support_max"]["mm"]<=15,
        "ramp_restart_swing_no_new_penetration":b_contact(new,"ramp_restart","swing_min")>=b_contact(old,"ramp_restart","swing_min")-2,
        "zero_browser_errors":not new["browser_errors"] and not old["browser_errors"],
    }

if __name__=="__main__":
    before=load(sys.argv[1])
    if len(sys.argv)==2:
        print(json.dumps(before, indent=2, ensure_ascii=False)); sys.exit()
    after=load(sys.argv[2])
    print(json.dumps({"scope":"Chromium WebGL with 760×440 touch-emulated viewport, fixed 60Hz clock; not FPS.",
                     "before":before,"after":after,"checks":checks(before,after)}, indent=2, ensure_ascii=False))
