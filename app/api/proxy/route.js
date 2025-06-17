export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');

  if (!url) {
    return Response.json({ error: 'Parâmetro domain é obrigatório' }, { status: 400 });
  }

  try {
    const response = await fetch(url);
    const html = await response.text();
    return Response.json(html);
  } catch (error) {
    return Response.json({ error: 'Falha ao buscar dados URL' }, { status: 500 });
  }
}