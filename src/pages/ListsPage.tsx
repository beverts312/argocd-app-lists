import * as React from 'react';
import {store} from '../store';
import {settings} from '../settings';

const useLists = () => {
  const [, tick] = React.useState(0);
  React.useEffect(() => store.subscribe(() => tick(n => n + 1)), []);
  return store.all();
};

const useEnabled = () => {
  const [, tick] = React.useState(0);
  React.useEffect(() => settings.subscribe(() => tick(n => n + 1)), []);
  return settings.enabled();
};

export const ListsPage = () => {
  const lists = useLists();
  const enabled = useEnabled();
  const [name, setName] = React.useState('');
  const [json, setJson] = React.useState('');
  const [error, setError] = React.useState('');

  const doImport = () => {
    try {
      store.importJson(json);
      setError('');
      setJson('');
    } catch (e) {
      setError(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div style={{padding: 20, maxWidth: 800}}>
      <h3>Application lists</h3>
      <label style={{display: 'block', margin: '12px 0'}}>
        <input type='checkbox' checked={enabled} onChange={e => settings.setEnabled(e.target.checked)} /> Show lists on the Applications page
        <div style={{color: '#6d7f8b', fontSize: 12}}>
          Adds the "+ List" buttons and the lists bar to /applications. Off by default; this page works either way.
        </div>
      </label>
      <p>
        Add apps to lists with the "+ List" button on the <a href='/applications'>Applications</a> page, then pick a list in the bar at the bottom.
        Lists are stored in this browser only.
      </p>
      <div style={{margin: '12px 0'}}>
        <input value={name} placeholder='New list name' onChange={e => setName(e.target.value)} />{' '}
        <button
          className='argo-button argo-button--base'
          disabled={!name.trim()}
          onClick={() => {
            store.create(name);
            setName('');
          }}>
          Create
        </button>
      </div>
      {lists.length === 0 && <p>No lists yet.</p>}
      {lists.map(l => (
        <div key={l.id} style={{border: '1px solid #d6dbe0', borderRadius: 4, padding: 10, marginBottom: 10}}>
          <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
            <input defaultValue={l.name} onBlur={e => store.rename(l.id, e.target.value)} style={{fontWeight: 600}} />
            <a href={`/applications?appList=${encodeURIComponent(l.id)}`}>Open ({l.apps.length})</a>
            <button className='argo-button argo-button--base-o' onClick={() => store.remove(l.id)}>
              Delete
            </button>
          </div>
          <ul>
            {l.apps.map(a => (
              <li key={`${a.namespace}/${a.name}`}>
                {a.namespace}/{a.name}{' '}
                <a href='#' onClick={e => (e.preventDefault(), store.removeApp(l.id, a))}>
                  remove
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <h4>Export / import</h4>
      <textarea readOnly rows={6} style={{width: '100%'}} value={store.exportJson()} />
      <textarea rows={4} style={{width: '100%', marginTop: 8}} placeholder='Paste exported JSON to replace all lists' value={json} onChange={e => setJson(e.target.value)} />
      <button className='argo-button argo-button--base' disabled={!json.trim()} onClick={doImport}>
        Import (replaces existing)
      </button>
      {error && <div style={{color: '#e96d76'}}>{error}</div>}
    </div>
  );
};
