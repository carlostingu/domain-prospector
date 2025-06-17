import whois from 'whois-json';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get('domain');

  if (!domain) {
    return Response.json({ error: 'Parâmetro domain é obrigatório' }, { status: 400 });
  }

  try {
    const result = await whois(domain);
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: 'Falha ao buscar dados WHOIS' }, { status: 500 });
  }
}