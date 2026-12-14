import os
import json
import shutil
import subprocess
import decky

PROFILES_FILE = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "profiles.json")
STATE_FILE = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "state.json")
RYZENADJ_BIN = shutil.which("ryzenadj") or "/usr/bin/ryzenadj"
INTEL_RAPL_PL1 = "/sys/class/powercap/intel-rapl/intel-rapl:0/constraint_0_power_limit_uw"
INTEL_RAPL_PL2 = "/sys/class/powercap/intel-rapl/intel-rapl:0/constraint_1_power_limit_uw"

class Plugin:
    def _read_state(self):
        if not os.path.exists(STATE_FILE):
            return {"active": "", "lang": "fr"}
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                return {
                    "active": data.get("active", ""),
                    "lang": data.get("lang", "fr")
                }
        except Exception:
            return {"active": "", "lang": "fr"}

    def _write_state(self, active=None, lang=None):
        state = self._read_state()
        if active is not None:
            state["active"] = active
        if lang is not None:
            state["lang"] = lang
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
        return state

    async def get_state(self):
        return self._read_state()

    async def set_language(self, lang: str):
        self._write_state(lang=lang)
        return lang

    async def get_profiles(self):
        if not os.path.exists(PROFILES_FILE):
            return []
        try:
            with open(PROFILES_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            decky.logger.error(f"Erreur lecture profils: {e}")
            return []

    async def save_profile(self, name: str, watts: int):
        profiles = await self.get_profiles()
        name = name.strip() or f"Profil {watts}W"
        updated = False
        for p in profiles:
            if p["name"].lower() == name.lower():
                p["watts"] = int(watts)
                updated = True
                break
        if not updated:
            profiles.append({"name": name, "watts": int(watts)})
        with open(PROFILES_FILE, "w", encoding="utf-8") as f:
            json.dump(profiles, f, indent=2)
        return profiles

    async def delete_profile(self, name: str):
        profiles = await self.get_profiles()
        profiles = [p for p in profiles if p["name"] != name]
        with open(PROFILES_FILE, "w", encoding="utf-8") as f:
            json.dump(profiles, f, indent=2)
        return profiles

    async def apply_tdp(self, watts: int, name: str = ""):
        watts = int(watts)
        success = False

        if os.path.exists(RYZENADJ_BIN):
            mw = watts * 1000
            try:
                subprocess.run(
                    [RYZENADJ_BIN, f"--stapm-limit={mw}", f"--fast-limit={mw}", f"--slow-limit={mw}"],
                    check=True, capture_output=True, text=True
                )
                success = True
            except Exception as e:
                decky.logger.error(f"Erreur ryzenadj : {e}")

        elif os.path.exists(INTEL_RAPL_PL1):
            uw = watts * 1000000
            try:
                with open(INTEL_RAPL_PL1, "w") as f:
                    f.write(str(uw))
                if os.path.exists(INTEL_RAPL_PL2):
                    with open(INTEL_RAPL_PL2, "w") as f:
                        f.write(str(uw))
                success = True
            except Exception as e:
                decky.logger.error(f"Erreur Intel RAPL : {e}")

        if success:
            self._write_state(active=name)
        return success
