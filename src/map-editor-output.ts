import { safe, table } from './format.js';

// The map editor's API answers with codes ({ code, detail }); these are the words for them. An unknown code gets a general message.
export interface Problem { code: string; detail?: any; index?: number }

const number = (value: unknown) => typeof value === 'number' ? value.toLocaleString('en-US') : safe(value);
const amount = (value: number) => value >= 100 ? number(Math.round(value)) : String(Number(value.toPrecision(2)));
const counted = (count: number, one: string, many = `${one}s`) => `${number(count)} ${count === 1 ? one : many}`;
const most = (detail: any) => detail?.limit === undefined ? '' : ` (${detail.count === undefined ? '' : `${number(detail.count)}, `}the most is ${number(detail.limit)})`;

const errors: Record<string, (detail: any) => string> = {
  not_an_editor: () => "You aren't a map editor yet. Ask in the #globe-beta channel on Discord: marineverse discord open",
  outside_region: () => 'This is outside the area you can edit.',
  kind_not_allowed: () => "You can't edit this kind of item. marineverse globe map editor status shows what you can.",
  cannot_apply: () => "You can't apply this yourself. Use marineverse globe map editor submit to send it for review.",
  changed_since: () => 'This changed on the map in the meantime. Export it again and redo your change.',
  idempotency_conflict: () => 'This submission was already used for something else.',
  cancelled: () => 'Another run of this command took over the same file, so this one sent nothing. See what became of it: marineverse globe map editor edits list',
  wrong_state: () => "This isn't possible in the edit's current state. marineverse globe map editor edits show tells more.",
  no_version: () => 'The "version" is missing, so nobody can tell whether it changed since. Keep it, or export again.',
  unknown_id: () => 'This id isn\'t on the map. Leave "id" out to add something new.',
  unknown_layer: () => '"layer" should be mark, port, open-water, new-land or land.',
  unknown_type: detail => detail?.field ? `Unknown ${safe(detail.field)}. Export a similar mark to see which values are used.` : 'Unknown type. Ports are port, marina or anchorage; marineverse globe map editor status lists the mark types.',
  invalid_position: () => 'The position should be [longitude, latitude].',
  invalid_lights: () => '"lights" should be a list of lights.',
  incomplete_light: () => 'Give each new or changed light completely, with at least "colour" and "character".',
  same_number: () => 'Two lights have the same "number". Give a new light no number.',
  name_missing: () => 'A port needs a name.',
  name_too_long: detail => `The name is too long${most(detail)}.`,
  port_remove: () => "Ports can't be removed. Ask in the #globe-beta channel on Discord.",
  duplicate_id: () => 'This item is in the file twice.',
  nothing_changed: () => 'Nothing would change.',
  too_many_marks: detail => `This changes too many marks at once${most(detail)}.`,
  too_many_ports: detail => `This changes too many ports at once${most(detail)}.`,
  too_many_polygons: detail => `There are too many areas${most(detail)}.`,
  too_many_items: detail => `There are too many marks and ports${most(detail)}. Use a smaller range or fewer items.`,
  range_too_large: detail => `The range is too large${detail?.limit === undefined ? '' : ` (${number(detail.count)} km, the most is ${number(detail.limit)} km)`}.`,
  too_many_splits: detail => `There is too much land here: too many pieces${most(detail)}. Use a smaller range.`,
  too_much_land: detail => `There is too much land here: too many points${most(detail)}. Use a smaller range.`,
  invalid_shape: () => "This shape can't be used. Check that every outline is closed.",
  crosses_itself: () => 'The outline crosses itself. Move or remove a point.',
  shape_too_large: detail => detail?.limit === undefined ? 'This is too large for one edit: the area reaches too far, or there is over 5 MB. Split it.'
    : `The area has too many points${most(detail)}. Split or simplify it.`,
  no_land_here: () => 'There is no land here on our map, so nothing would change.',
  no_water_here: () => 'There is no water here on our map, so nothing would change.',
  mixed_land: () => 'One edit can open water or add land, not both. Send them as two files.',
  reason_missing: () => 'Say how you know, with --reason.',
  reason_too_long: detail => `The reason is too long${most(detail)}.`,
  invalid_rank: () => 'The rank should be from 3 (world) to 11 (local).',
  too_many_waiting: detail => `You have too many edits waiting for review${most(detail)}. Try again when some are done.`,
  too_many_applying: detail => `You have too many edits being applied${most(detail)}. Try again when they are done.`,
  slow_down: () => 'Too many requests. Try again in a minute.',
  // Why an item of a sent edit failed
  boats_in_area: () => 'There are boats in this area.',
  newer_edit_exists: () => 'A newer edit changed the same place.',
  port_in_use: () => 'The port is in use.',
  permission_revoked: () => 'Your permission changed in the meantime.',
  water_failed: () => 'The water or land of this edit failed, so this was not changed. Send it again without that area.',
  error: () => 'Something went wrong on our side.',
};
// Undoing has no file to correct and no review to ask for
const undoErrors: typeof errors = {
  cannot_apply: () => "You can't undo this: that needs permission to apply changes in this place. Ask in the #globe-beta channel on Discord.",
  changed_since: () => 'Someone changed this since, so it stays as it is.',
};
const warnings: Record<string, (detail: any) => string> = {
  port_nearby: detail => `${safe(detail?.name)} is ${number(detail?.distance_m)} m away. Is this the same place?`,
  port_on_land: () => 'This place is on land on our map. You may also need to open water here.',
  boats_nearby: detail => `${number(detail?.count)} boats are within 3 km. Their anchoring depth may change.`,
  used_by_time_trial: () => "A time trial uses this port. Its distance won't change with the port.",
  not_connected: () => "This water doesn't touch the sea on our map, so boats can't sail in.",
  partly_water: () => 'Part of this is water already. Only the rest changes.',
  too_large_to_preview: () => 'Too large to preview the land that changes. An admin checks the details.',
  sectors_overlap: () => 'Light sectors overlap. Where they do, the first one is shown.',
};
const reviewReasons: Record<string, () => string> = {
  suggest_only: () => 'An admin checks your changes before they go on the map.',
  over_limit: () => 'This is larger than you can apply yourself, so an admin checks it first.',
};
const words = (texts: Record<string, (detail: any) => string>, general: string) => ({ code, detail }: Problem) => (
  Object.hasOwn(texts, code) ? texts[code]!(detail) : `${general} (${safe(code)})`);
export const errorText = words(errors, "This change can't be made.");
export const undoErrorText = words({ ...errors, ...undoErrors }, "This can't be undone.");
export const warningText = words(warnings, 'Check this carefully before you go on.');
export const reviewReasonText = words(reviewReasons, 'An admin checks this change first.');

// ---- What a command prints ----

const kinds: Record<string, string> = { seamark: 'marks', port: 'ports', land: 'water and land' };
const states: Record<string, string> = { pending: 'In review', applying: 'Being applied', applied: 'Applied', partly_applied: 'Partly applied', failed: "Couldn't be applied",
  rejected: 'Rejected', withdrawn: 'Withdrawn', undoing: 'Being undone', undone: 'Undone' };
const operations: Record<string, string> = { create: 'Add', update: 'Change', remove: 'Remove', undo: 'Undo' };
export const stateText = (value: string) => states[value] ?? safe(value);
const areaLayers: Record<string, string> = { 'open-water': 'open water', 'new-land': 'new land' };
const layerName = (layer: string) => areaLayers[layer] ?? safe(layer);
const itemName = ({ title, layer }: any) => title ? safe(title) : areaLayers[layer] ?? `a ${layerName(layer)}`;
// An applied item with a failure is one that couldn't be undone
const failure = ({ state, failure_code: code }: any) => !code ? '' : state === 'applied' ? `Not undone: ${undoErrorText({ code })}` : errorText({ code });
const position = (value: any) => Array.isArray(value) ? `${Number(value[1]).toFixed(5)}, ${Number(value[0]).toFixed(5)}` : '—';

function lights(value: any): string {
  if (!Array.isArray(value)) return 'unknown';
  if (value.length > 3) return `${value.length} lights`;
  return value.map(light => [light.colour, `${light.character ?? ''}${light.group ? `(${light.group})` : ''}`, light.period && `${light.period}s`, light.height && `${light.height}m`,
    light.range && `${light.range}nm`, light.sector_start !== undefined && `${light.sector_start}°–${light.sector_end}°`].filter(Boolean).map(safe).join(' ')).join(' + ') || 'none';
}
function change({ field, before, after }: any, operation: string): string {
  if (field === 'remove') return '';
  const text = field === 'lights' ? lights : field === 'position' ? position : (value: unknown) => value === '' || value == null ? 'none' : `"${safe(value)}"`;
  if (operation === 'create') return `${safe(field)} ${text(after)}`;
  // Two long light lists can read the same in short
  return text(before) === text(after) ? `${safe(field)} (details)` : `${safe(field)} ${text(before)} → ${text(after)}`;
}

const shown = 10;
// lineLimit: how many lines of each list. Before sending, everything that will change is shown.
function previewText({ items, unchanged, water, new_land, errors: general, review_reasons, can_apply, not_used }: any, lineLimit = shown): string {
  const about = (item: any) => `${itemName(item)} (${item.title ? `${layerName(item.layer)}, ` : ''}features[${item.index}])`;
  const changes = items.filter((item: any) => item.changes.length);
  const problems = [...items.flatMap((item: any) => item.errors.map((error: any) => `${about(item)}: ${error.message}`)),
    ...(water?.errors ?? []).map((error: any) => `Open water: ${error.message}`), ...(new_land?.errors ?? []).map((error: any) => `New land: ${error.message}`), ...general.map((error: any) => error.message)];
  const notes = [...items.flatMap((item: any) => item.warnings.map((warning: any) => `${about(item)}: ${warning.message}`)),
    ...(water?.warnings ?? []).map((warning: any) => `Open water: ${warning.message}`), ...(new_land?.warnings ?? []).map((warning: any) => `New land: ${warning.message}`)];
  const list = (title: string, lines: string[]) => lines.length
    ? [title, ...lines.slice(0, lineLimit).map(line => `  ${line}`), ...(lines.length > lineLimit ? [`  … and ${lines.length - lineLimit} more (--json shows all)`] : [])] : [];
  const size = ({ area_km2, points, across_km, splits }: any) => `${amount(area_km2)} km², ${counted(points, 'point')}, ${amount(across_km)} km across, touching ${counted(splits, 'piece')} of land`;
  const landLines = water?.size ? [
    `  Open water: ${size(water.size)}`,
    ...(water.removed_km2 == null ? [] : [`    Land that becomes water: ${amount(water.removed_km2)} km²`]),
    `    Connected to the sea: ${water.connected === null ? 'not checked' : water.connected ? 'yes' : 'no'}`] : new_land?.size ? [
    `  New land: ${size(new_land.size)}`,
    ...(new_land.added_km2 == null ? [] : [`    Water that becomes land: ${amount(new_land.added_km2)} km²`])] : [];
  return [
    ...list('What will change', changes.map((item: any) => `${operations[item.operation] ?? safe(item.operation)} ${about(item)}: ${item.changes.map((c: any) => change(c, item.operation)).filter(Boolean).join('; ')}`.replace(/: $/, ''))),
    ...(landLines.length ? [...(changes.length ? [] : ['What will change']), ...landLines] : []),
    ...(unchanged ? [`Unchanged: ${counted(unchanged, 'mark or port', 'marks and ports')}`] : []),
    ...(not_used.land ? [`Not used: ${counted(not_used.land, 'land area')} (only for reference)`] : []),
    ...(not_used.other ? [`Not used: ${counted(not_used.other, 'line, point or empty shape', 'lines, points or empty shapes')} without a "mark" or "port" layer`] : []),
    ...list('Check', notes),
    ...list('Problems', problems),
    ...(problems.length ? [] : [can_apply ? 'Within your limits: you can apply this.' : `Needs review. ${review_reasons.map((reason: any) => reason.message).join(' ')}`.trim()]),
  ].join('\n');
}

function title({ marks, ports, water, new_land, name, operation }: any): string {
  const parts = [marks && counted(marks, 'mark'), ports && counted(ports, 'port'), water && 'open water', new_land && 'new land'].filter(Boolean).join(', ');
  return `${operations[operation] ?? 'Change'} ${name ? safe(name) : parts}`;
}

const editCommand = (action: string, uuid: string) => `marineverse globe map editor edits ${action} ${safe(uuid)}`;
function submissionText({ submission, already_sent }: any): string {
  const { submission_uuid: uuid } = submission;
  return [
    ...(already_sent ? ['This file had arrived already, so it was not sent again.'] : []),
    `${title(submission.title)} · ${stateText(submission.state)}`,
    `Edit: ${safe(uuid)} · Sent ${safe(submission.created_at)}`,
    ...(submission.reason ? [`Reason: ${safe(submission.reason)}`] : []),
    ...(submission.review_note ? [`Admin: ${safe(submission.review_note)}`] : []),
    ...(submission.failure_code && !submission.items ? [`Note: ${failure(submission)}`] : []),
    ...(submission.items ? ['', table(submission.items, [['KIND', item => layerName(item.layer)], ['NAME', itemName], ['CHANGE', item => operations[item.operation] ?? item.operation],
      ['STATE', item => stateText(item.state)], ['NOTE', failure], ['UUID', item => item.id]])] : [`See how it goes: ${editCommand('show', uuid)}`]),
    ...(submission.can_undo ? [`Undo it: ${editCommand('undo', uuid)}`] : []),
    ...(submission.can_withdraw ? [`Take it back: ${editCommand('withdraw', uuid)}`] : []),
  ].join('\n');
}

function statusText({ admin, permissions, limits, mark_types }: any): string {
  const degrees = (values: number[]) => `${Math.min(...values).toFixed(3)} to ${Math.max(...values).toFixed(3)}`;
  const places = ({ whole_world, region }: any) => whole_world ? ['everywhere'] : region.coordinates.map(([outer]: any) => (
    `latitude ${degrees(outer.map((p: any) => p[1]))}, longitude ${degrees(outer.map((p: any) => p[0]))}`));
  const { direct_water: direct } = limits;
  return [
    ...(permissions.length ? [`You can edit the map${admin ? ' as an admin' : ''}`] : [errorText({ code: 'not_an_editor' })]),
    ...permissions.flatMap((permission: any) => [`  ${permission.level === 'apply' ? 'Apply changes to' : 'Suggest changes to'} ${permission.kinds.map((kind: string) => kinds[kind] ?? safe(kind)).join(', ')}, in:`,
      ...places(permission).map((line: string) => `    ${line}`)]),
    'Limits',
    `  Export: ${number(limits.range_km)} km range, ${number(limits.items_out)} marks and ports, ${number(limits.land_splits_out)} pieces of land with ${number(limits.land_points_out)} points`,
    `  One edit: ${number(limits.marks)} marks, ${number(limits.ports)} ports, ${number(limits.water_polygons)} areas of water or land, ${number(limits.upload_bytes / 1e6)} MB`,
    `  Water or land without review: ${number(direct.area_km2)} km², ${number(direct.points)} points, ${number(direct.across_km)} km across, touching ${number(direct.splits)} pieces of land`,
    `  At the same time: ${number(limits.waiting)} edits waiting for review, ${number(limits.applying)} being applied`,
    `Mark types: ${mark_types.map(safe).join(', ')}`,
  ].join('\n');
}

export function mapEditorHuman(data: any): string | undefined {
  if (data.map_editor) return statusText(data.map_editor);
  if (data.map_file) {
    const { file, marks, ports, land } = data.map_file;
    return `Saved ${[marks !== undefined && counted(marks, 'mark'), ports !== undefined && counted(ports, 'port'), land !== undefined && counted(land, 'land area')].filter(Boolean).join(', ')} in ${safe(file)}.`;
  }
  if (data.water_file) {
    const { file, areas } = data.water_file;
    return [`Saved ${counted(areas.length, 'water area')} in ${safe(file)}. Data: OpenStreetMap contributors (ODbL).`, `${areas.length > shown ? `The ${shown} largest:\n` : ''}${
      table(areas.slice(0, shown), [['NAME', area => area.name], ['KIND', area => area.kind], ['AREA (km²)', area => amount(area.area_km2)], ['POINTS', area => area.points], ['ID', area => area.id]])}`,
      'Keep only the areas you want to open, then preview the file.'].join('\n');
  }
  if (data.submission) return submissionText(data);
  if (data.submissions) return `${table(data.submissions, [['STATE', s => stateText(s.state)], ['WHAT', s => title(s.title)], ['SENT (UTC)', s => s.created_at],
    ['CAN UNDO', s => s.can_undo ? 'yes' : 'no'], ['CAN WITHDRAW', s => s.can_withdraw ? 'yes' : 'no'], ['NOTE', failure], ['UUID', s => s.submission_uuid]])}\nPage ${safe(data.page)} of ${safe(data.pages)}`;
  if (data.preview) return previewText(data.preview, data.sending ? Infinity : shown);
}
