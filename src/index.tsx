import { useState, useEffect } from "react";
import {
  PanelSection,
  PanelSectionRow,
  TextField,
  SliderField,
  ButtonItem,
  DropdownItem,
  DialogButton,
  Focusable
} from "@decky/ui";
import { callable, definePlugin } from "@decky/api";
import { FaBolt, FaTrash } from "react-icons/fa";

interface Profile {
  name: string;
  watts: number;
}

interface AppState {
  active: string;
  lang: "fr" | "en";
}

const TEXTS = {
  fr: {
    activeSection: "Profil TDP Actif",
    emptyHint: "Créez un profil ci-dessous pour commencer.",
    choosePlaceholder: "Choisir un profil...",
    newSection: "Nouveau Profil",
    powerLabel: "Puissance (Watts)",
    nameLabel: "Nom (ex: Éco, Cyberpunk...)",
    saveBtn: "Enregistrer le profil",
    deleteSection: "Supprimer un profil",
    langSection: "Langue / Language"
  },
  en: {
    activeSection: "Active TDP Profile",
    emptyHint: "Create a profile below to get started.",
    choosePlaceholder: "Select a profile...",
    newSection: "New Profile",
    powerLabel: "Power Limit (Watts)",
    nameLabel: "Name (e.g. Eco, Cyberpunk...)",
    saveBtn: "Save Profile",
    deleteSection: "Delete a Profile",
    langSection: "Language / Langue"
  }
};

const getProfiles = callable<[], Profile[]>("get_profiles");
const getState = callable<[], AppState>("get_state");
const setLanguage = callable<[lang: string], string>("set_language");
const saveProfile = callable<[name: string, watts: number], Profile[]>("save_profile");
const deleteProfile = callable<[name: string], Profile[]>("delete_profile");
const applyTdp = callable<[watts: number, name: string], boolean>("apply_tdp");

function Content() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<string>("");
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [name, setName] = useState<string>("");
  const [watts, setWatts] = useState<number>(25);

  useEffect(() => {
    getProfiles().then(setProfiles);
    getState().then((st) => {
      setActiveProfile(st.active || "");
      setLang(st.lang === "en" ? "en" : "fr");
    });
  }, []);

  const t = TEXTS[lang];

  const handleSave = async () => {
    const updated = await saveProfile(name, watts);
    setProfiles(updated);
    setName("");
  };

  const handleSelectName = async (selectedName: string) => {
    const found = profiles.find((p) => p.name === selectedName);
    if (!found) return;
    setActiveProfile(found.name);
    await applyTdp(found.watts, found.name);
  };

  const handleDelete = async (profileName: string) => {
    const updated = await deleteProfile(profileName);
    setProfiles(updated);
    if (activeProfile === profileName) {
      setActiveProfile("");
    }
  };

  const handleLangChange = async (newLang: "fr" | "en") => {
    setLang(newLang);
    await setLanguage(newLang);
  };

  const dropdownOptions = profiles.map((p) => ({
    data: p.name,
    label: `${p.name} (${p.watts}W)`
  }));

  const langOptions = [
    { data: "fr", label: "Français" },
    { data: "en", label: "English" }
  ];

  return (
    <div>
      <PanelSection title={t.activeSection}>
        <PanelSectionRow>
          {profiles.length === 0 ? (
            <div style={{ opacity: 0.7, fontSize: "13px" }}>
              {t.emptyHint}
            </div>
          ) : (
            <DropdownItem
              layout="below"
              rgOptions={dropdownOptions}
              selectedOption={activeProfile}
              strDefaultLabel={t.choosePlaceholder}
              onChange={(option) => handleSelectName(option.data)}
            />
          )}
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t.newSection}>
        <PanelSectionRow>
          <SliderField
            label={t.powerLabel}
            value={watts}
            min={10}
            max={75}
            step={1}
            showValue={true}
            onChange={(val) => setWatts(val)}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <TextField
            label={t.nameLabel}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={handleSave}>
            {t.saveBtn}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {profiles.length > 0 && (
        <PanelSection title={t.deleteSection}>
          {profiles.map((p) => (
            <PanelSectionRow key={p.name}>
              <Focusable
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  gap: "8px"
                }}
              >
                <span style={{ fontSize: "14px" }}>
                  {activeProfile === p.name ? `✓ ${p.name} (${p.watts}W)` : `${p.name} (${p.watts}W)`}
                </span>
                <DialogButton
                  style={{
                    minWidth: "40px",
                    width: "40px",
                    padding: "8px",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center"
                  }}
                  onClick={() => handleDelete(p.name)}
                >
                  <FaTrash />
                </DialogButton>
              </Focusable>
            </PanelSectionRow>
          ))}
        </PanelSection>
      )}

      <PanelSection title={t.langSection}>
        <PanelSectionRow>
          <DropdownItem
            layout="below"
            rgOptions={langOptions}
            selectedOption={lang}
            onChange={(option) => handleLangChange(option.data)}
          />
        </PanelSectionRow>
      </PanelSection>
    </div>
  );
}

export default definePlugin(() => ({
  name: "Célestia TDP",
  content: <Content />,
  icon: <FaBolt />,
}));
