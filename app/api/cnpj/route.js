export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const cnpj = searchParams.get('cnpj');

  if (!cnpj) {
    return Response.json({ error: 'Parâmetro CNPJ é obrigatório' }, { status: 400 });
  }

  try {
    const cleanedCnpj = cnpj.replace(/\D/g, '');
    const response = await fetch(`https://receitaws.com.br/v1/cnpj/${cleanedCnpj}`, {
      headers: {
        'Accept': 'application/json',
      }
    });

    const data = await response.json();
    return Response.json(data);
  } catch (error) {
    return Response.json({ error: 'Falha ao buscar dados do CNPJ' }, { status: 500 });
  }
}