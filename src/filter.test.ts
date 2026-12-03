import {describe, expect, it} from 'vitest';
import {activeListId, appFromHref, isMember, withList} from './filter';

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
