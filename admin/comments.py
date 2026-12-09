"""Reader margins: first-party, plain-text, premoderated article discussions."""
from flask import abort, g, make_response, redirect, render_template, request, url_for
from .store import db, now, session

PAGE_SIZE = 20


def batch(where, params):
    cursor = request.args.get('before', type=int)
    if cursor is not None and 0 < cursor < 2**63:
        where += ' AND id < ?'
        params += (cursor,)
    rows = db().execute(f'SELECT * FROM comments WHERE {where} ORDER BY id DESC LIMIT ?',
                        (*params, PAGE_SIZE + 1)).fetchall()
    return rows[:PAGE_SIZE], rows[PAGE_SIZE - 1]['id'] if len(rows) > PAGE_SIZE else None


def article(page, content, record, assembler):
    if not g.csrf:
        session()
    slug = page['key']
    rows, older = batch('slug=? AND approved=1', (slug,))
    margin = render_template('reader_margin.html', slug=slug, rows=rows, older=older)
    response = make_response(assembler.assemble(page, content, record, comments=margin))
    response.headers['Cache-Control'] = 'private, no-store'
    return response


def install(app, staff, throttle):
    @app.post('/pages/<name>.html')
    def submit_comment(name):
        if name != 'article' and not db().execute('SELECT 1 FROM stories WHERE slug=?', (name,)).fetchone():
            abort(404)
        byline = request.form.get('byline', '').strip()
        body = request.form.get('comment', '').strip()
        if len(byline) > 60 or not 1 <= len(body) <= 1500:
            abort(400, description='Use up to 60 characters for your name and 1–1,500 for your comment.')
        throttle('reader-comment:' + str(request.remote_addr), 6)
        db().execute('INSERT INTO comments(slug,byline,body,created) VALUES(?,?,?,?)',
                     (name, byline or 'A reader', body, now()))
        db().commit()
        return redirect(url_for('public', name=name, submitted='yes', _anchor='comments'), 303)

    @app.get('/admin/comments')
    @staff(publisher=True)
    def comment_desk():
        published = request.args.get('view') == 'published'
        rows, older = batch('approved=?', (int(published),))
        return render_template('comment_desk.html', rows=rows, older=older, published=published)

    @app.post('/admin/comments/<int:cid>')
    @staff(publisher=True)
    def moderate_comment(cid):
        action = request.form.get('decision')
        if action == 'approve':
            result = db().execute('UPDATE comments SET approved=1 WHERE id=? AND approved=0', (cid,))
        elif action == 'remove':
            result = db().execute('DELETE FROM comments WHERE id=?', (cid,))
        else:
            abort(400)
        if not result.rowcount:
            abort(404)
        db().commit()
        return redirect(url_for('comment_desk', view=request.form.get('view', 'pending')), 303)
