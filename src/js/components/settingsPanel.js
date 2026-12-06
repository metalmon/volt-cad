import React, { Component } from "react";
import DialogRow from "./dialogRow";
import Switch from "./switch";
import { SideKickContent } from "./sideKick";
import { t } from '../i18n';

const SNAP_SETTINGS = [
  { key: 'endsnap',           label: t('End Snap') },
  { key: 'midsnap',           label: t('Mid Snap') },
  { key: 'centresnap',        label: t('Centre Snap') },
  { key: 'quadrantsnap',      label: t('Quadrant Snap') },
  { key: 'nearestsnap',       label: t('Nearest Snap') },
  { key: 'tangentsnap',       label: t('Tangent Snap') },
  { key: 'nodesnap',          label: t('Node Snap') },
  { key: 'perpendicularsnap', label: t('Perpendicular Snap') },
];

const POLAR_ANGLE_OPTIONS = [5, 10, 15, 22.5, 30, 45, 90];

const TRACKING_SETTINGS = [
  { key: 'polar',      label: t('Polar') },
  { key: 'ortho',      label: t('Ortho') },
  { key: 'polarangle', label: t('Polar Angle'), type: 'select', options: POLAR_ANGLE_OPTIONS.map((a) => ({ value: a, label: `${a}°` })) },
];

const CANVAS_SETTINGS = [
  { key: 'drawgrid', label: t('Draw Grid') },
];

export default class SettingsPanel extends Component {
  getSetting(key) {
    try {
      return this.props.core.settings.getSetting(key);
    } catch {
      return undefined;
    }
  }

  onToggle(key, value) {
    try {
      this.props.core.settings.setSetting(key, value);
      this.forceUpdate();
    } catch {
      // setting update failed
    }
  }

  onSelectChange(key, value) {
    try {
      this.props.core.settings.setSetting(key, Number(value));
      this.forceUpdate();
    } catch {
      // setting update failed
    }
  }

  renderGroup(title, settings) {
    return (
      <React.Fragment key={title}>
        <div className="settings-group-header">{title}</div>
        <div className="sidekick-row-group">
          {settings.map(({ key, label, type, options }) => (
            <DialogRow
              key={key}
              label={label}
              suffix={
                type === 'select' ? (
                  <select
                    className="dialogrow-input dialogrow-input--select"
                    onChange={(e) => this.onSelectChange(key, e.target.value)}
                    value={(() => { const v = this.getSetting(key); return options.some((o) => o.value === v) ? v : options[0]?.value; })()}
                  >
                    {options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : (
                  <Switch checked={!!this.getSetting(key)} onChange={(e) => this.onToggle(key, e.target.checked)} />
                )
              }
              variant="form"
            />
          ))}
        </div>
      </React.Fragment>
    );
  }

  render() {
    return (
      <SideKickContent>
        <div className="sidekick-content-list">
          {this.renderGroup('Snaps', SNAP_SETTINGS)}
          {this.renderGroup('Tracking', TRACKING_SETTINGS)}
          {this.renderGroup('Canvas', CANVAS_SETTINGS)}
        </div>
      </SideKickContent>
    );
  }
}
