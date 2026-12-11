/* global $ */
$(function () {
  const profileKey = 'tweeter:posting-profile';
  const examples = [
    { author: 'Jordan Park', handle: 'jordanbuilds', minutes: 8, text: 'My first layout now works on my phone. Checking at a narrow width caught the bug.' },
    { author: 'Casey Chen', handle: 'caseydev', minutes: 35, text: 'Today’s win: the character counter and the server finally agree about emoji.' },
    { author: 'Morgan Reed', handle: 'morganmakes', minutes: 72, text: 'I got the feed loading without a page refresh. Next up: checking what happens if the request fails.' },
    { author: 'Maya Desai', handle: 'mayamakes', minutes: 118, text: 'Practised my portfolio walkthrough today. Three minutes goes quickly when you explain the trade-offs.' },
    { author: 'Lucas Tremblay', handle: 'lucaslearns', minutes: 184, text: 'Finally got the TinyApp redirect working. The visit counter was my favourite part to test.' },
    { author: 'Amara Brooks', handle: 'amaracodes', minutes: 305, text: 'Our checkout flow now has a useful empty cart state. The before and after is worth a look.' },
    { author: 'Sofia Laurent', handle: 'sofiasql', minutes: 490, text: 'Built a date filter for my rental search. Testing two overlapping bookings caught a mistake in my query.' },
    { author: 'Eli Dubois', handle: 'elidev', minutes: 1370, text: 'Tomorrow’s study session: pair on a JavaScript exercise, then trade feedback on our project READMEs.' },
  ];
  const $form = $('#post-form');
  const $text = $form.find('[name="text"]');
  const $author = $form.find('[name="author"]');
  const $handle = $form.find('[name="handle"]');
  const $post = $form.find('button[type="submit"]');
  const $error = $('#publish-error');
  const $status = $('#status');
  const $timeline = $('#tweets-container');
  const $compose = $('#compose');
  const $toggle = $('#toggle-composer');
  const $examples = $('#example-posts');
  const $exampleToggle = $('#toggle-examples');
  const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  let submitting = false;
  let loadVersion = 0;

  function countCharacters() {
    const text = $text.val();
    const remaining = 140 - Array.from(text).length;
    $('#counter').toggleClass('over-limit', remaining < 0).text(
      remaining >= 0 ? remaining + ' characters left' : -remaining + ' characters over the limit'
    );
    $post.prop('disabled', submitting || !text.trim() || remaining < 0);
  }

  function formatTime(date) {
    const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return relativeTime.format(-minutes, 'minute');
    if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
    return date.toLocaleDateString();
  }

  function initialsFor(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  }

  function updateProfile() {
    const author = $author.val().trim() || 'Guest';
    const handle = $handle.val().trim().replace(/^@/, '').toLowerCase();
    $('#profile-avatar').text(initialsFor(author));
    $('#profile-name').text(author);
    $('#profile-handle').prop('hidden', !handle).text(handle ? '@' + handle : '');
  }

  function setComposer(open, $focus = $text) {
    $compose.prop('hidden', !open);
    $toggle.attr('aria-expanded', String(open));
    if (open) $focus.trigger('focus');
  }

  function renderPost(post) {
    const date = new Date(post.created_at);
    const identity = $('<div>').addClass('post-identity').append($('<strong>').text(post.author));
    if (post.handle) $('<span>').addClass('handle').text('@' + post.handle).appendTo(identity);
    return $('<article>').addClass('panel post').append(
      $('<header>').append(
        $('<span>').addClass('avatar').attr('aria-hidden', 'true').text(initialsFor(post.author)),
        identity,
        $('<time>').attr({ datetime: date.toISOString(), title: date.toLocaleString() }).text(formatTime(date))
      ),
      $('<p>').text(post.text)
    );
  }

  function loadTimeline() {
    const version = ++loadVersion;
    $('#refresh').prop('disabled', true);
    $timeline.attr('aria-busy', 'true');
    $status.text('Loading posts…');
    $.getJSON('/tweets').done(posts => {
      if (version !== loadVersion) return;
      $timeline.empty().append(posts.map(renderPost));
      $status.text(posts.length ? '' : 'No posts yet.');
    }).fail(() => {
      if (version === loadVersion) $status.text('Posts could not load. Select Refresh to try again.');
    }).always(() => {
      if (version === loadVersion) {
        $('#refresh').prop('disabled', false);
        $timeline.attr('aria-busy', 'false');
      }
    });
  }

  try {
    const profile = JSON.parse(localStorage.getItem(profileKey));
    if (typeof profile?.author === 'string' && typeof profile.handle === 'string') {
      $author.val(profile.author);
      $handle.val(profile.handle);
    }
  } catch {
    // Posting also works when browser storage is unavailable.
  }

  $author.add($handle).on('input', updateProfile);
  $text.on('input', countCharacters);
  $toggle.on('click', () => setComposer($compose.prop('hidden')));
  $('#edit-profile').on('click', () => setComposer(true, $author));
  function showExamples(opening) {
    if (opening) {
      const now = Date.now();
      $('#sample-feed').empty().append(examples.map(example =>
        renderPost({ ...example, created_at: now - example.minutes * 60000 })
      ));
    }
    $examples.prop('hidden', !opening);
    $exampleToggle.attr('aria-expanded', String(opening)).text(opening ? 'Hide sample posts' : 'Show sample posts');
  }
  $exampleToggle.on('click', () => showExamples($examples.prop('hidden')));
  if ($examples.is('[data-show-on-load]')) showExamples(true);
  $('#refresh').on('click', loadTimeline);
  $form.on('submit', event => {
    event.preventDefault();
    if ($post.prop('disabled')) return;
    submitting = true;
    countCharacters();
    $error.prop('hidden', true);
    $.ajax({
      url: '/tweets',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ author: $author.val(), handle: $handle.val(), text: $text.val() })
    }).done(saved => {
      try {
        localStorage.setItem(profileKey, JSON.stringify({ author: saved.author, handle: saved.handle }));
      } catch {
        // The post was saved even if the browser could not remember the profile.
      }
      $text.val('');
      loadTimeline();
      $text.trigger('focus');
    }).fail(response => {
      $error.text(response.responseJSON?.error || 'Your post could not be saved. Try again.').prop('hidden', false);
    }).always(() => {
      submitting = false;
      countCharacters();
    });
  });
  updateProfile();
  countCharacters();
  loadTimeline();
});
