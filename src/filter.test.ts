import {describe, expect, it} from 'vitest';
import {activeListId, appFromHref, isMember, namesRegex, withList} from './filter';

describe('filter', () => {
  it('parses app links', () => {
    expect(appFromHref('/applications/argocd/guestbook')).toEqual({namespace: 'argocd', name: 'guestbook'});
    expect(appFromHref('https://x/applications/argocd/guestbook?view=tree')).toEqual({namespace: 'argocd', name: 'guestbook'});
    expect(appFromHref('/applications?proj=a')).toBeNull();
    expect(appFromHref(null)).toBeNull();
  });

  it('sets and clears the list param without touching others', () => {
    expect(withList('?proj=a&health=Healthy', 'abc')).toBe('?proj=a&health=Healthy&appList=abc');
    expect(withList('?proj=a&appList=abc', null)).toBe('?proj=a');
    expect(withList('?appList=abc', null)).toBe('');
    expect(activeListId('?proj=a&appList=abc')).toBe('abc');
    expect(activeListId('')).toBeNull();
  });

  it('checks membership by namespace and name', () => {
    const list = {id: '1', name: 'l', apps: [{namespace: 'argocd', name: 'a'}]};
    expect(isMember(list, {namespace: 'argocd', name: 'a'})).toBe(true);
    expect(isMember(list, {namespace: 'other', name: 'a'})).toBe(false);
  });
});

describe('namesRegex', () => {
  const list = (names: string[]) => ({id: 'x', name: 'x', apps: names.map(name => ({name, namespace: 'argocd'}))});

  it('anchors and alternates app names', () => {
    const re = new RegExp(namesRegex(list(['temporal', 'core-api'])));
    expect(re.test('temporal')).toBe(true);
    expect(re.test('core-api')).toBe(true);
    expect(re.test('temporal-worker')).toBe(false);
    expect(re.test('my-core-api')).toBe(false);
  });

  it('escapes regex metacharacters in names', () => {
    const re = new RegExp(namesRegex(list(['a.b'])));
    expect(re.test('a.b')).toBe(true);
    expect(re.test('axb')).toBe(false);
  });

  it('matches nothing for an empty list', () => {
    expect(new RegExp(namesRegex(list([]))).test('anything')).toBe(false);
  });
});
