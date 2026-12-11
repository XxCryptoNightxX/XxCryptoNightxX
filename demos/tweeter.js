(() => {
  const key = 'portfolio:tweeter:posts';
  $.ajaxTransport('+json +*', options => {
    if (new URL(options.url, location.href).pathname !== '/tweets') return;
    return {
      send(_headers, complete) {
        try {
          const posts = JSON.parse(localStorage.getItem(key) || '[]');
          if (options.type === 'GET') {
            complete(200, 'OK', { json: posts }, 'Content-Type: application/json');
            return;
          }
          const { author, handle, text } = JSON.parse(options.data);
          const post = {
            author: author.trim() || 'Guest',
            handle: handle.trim().replace(/^@/, '').toLowerCase(),
            text: text.trim(),
            created_at: Date.now(),
          };
          if (!post.text || Array.from(post.text).length > 140 || !/^[a-z0-9_]{0,24}$/.test(post.handle)) {
            complete(422, 'Invalid post', { json: { error: 'Enter a short post and a valid handle.' } });
            return;
          }
          localStorage.setItem(key, JSON.stringify([post, ...posts]));
          complete(201, 'Created', { json: post }, 'Content-Type: application/json');
        } catch {
          complete(500, 'Browser storage unavailable');
        }
      },
      abort() {},
    };
  });
})();
