import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import UserAvatar from '@/components/UserAvatar.vue';
import UserIcon from '@/assets/icons/icon_user.png';

const mountAvatar = (props = {}) => mount(UserAvatar, { props, attrs: { alt: 'avatar', class: 'w-11 h-11' } });

describe('UserAvatar', () => {
  it('shows the given image', () => {
    const img = mountAvatar({ src: 'https://example.com/a.png' }).find('img');
    expect(img.attributes('src')).toBe('https://example.com/a.png');
    expect(img.attributes('alt')).toBe('avatar');
    expect(img.classes()).toContain('w-11');
  });

  it.each([undefined, null, ''])('shows the default icon when src is %s', src => {
    expect(mountAvatar({ src }).find('img').attributes('src')).toBe(UserIcon);
  });

  it('falls back to the default icon when the image fails to load', async () => {
    const wrapper = mountAvatar({ src: 'https://example.com/broken.png' });
    await wrapper.find('img').trigger('error');
    expect(wrapper.find('img').attributes('src')).toBe(UserIcon);
  });

  it('tries the new image again when src changes after a failure', async () => {
    const wrapper = mountAvatar({ src: 'https://example.com/broken.png' });
    await wrapper.find('img').trigger('error');
    await wrapper.setProps({ src: 'https://example.com/new.png' });
    expect(wrapper.find('img').attributes('src')).toBe('https://example.com/new.png');
  });
});
