'use client';
import { useState } from 'react';
import Image from 'next/image';
import {
  FiSearch,
  FiDownload,
  FiGlobe,
  FiUser,
  FiMail,
  FiPhone,
  FiHome,
  FiMapPin,
  FiAlertCircle,
  FiLoader,
  FiUsers,
  FiDollarSign,
  FiCalendar,
  FiActivity
} from 'react-icons/fi';

export default function DomainProspector() {
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [whoisData, setWhoisData] = useState(null);
  const [cnpjData, setCnpjData] = useState(null);

  const fetchData = async () => {
    if (!domain) {
      setError('Por favor, digite um domínio');
      return;
    }

    setLoading(true);
    setError(null);
    setWhoisData(null);
    setCnpjData(null);

    try {
      // Buscar dados WHOIS
      const whoisResponse = await fetch(`/api/whois?domain=${domain}`);
      const whoisResult = await whoisResponse.json();
      setWhoisData(whoisResult);

      // Se for domínio brasileiro e tiver CNPJ, buscar dados do CNPJ
      if (domain.endsWith('.br') && whoisResult.ownerid) {
        try {
          const cnpjResponse = await fetch(`/api/cnpj?cnpj=${whoisResult.ownerid}`);
          const cnpjResult = await cnpjResponse.json();
          if (cnpjResult.status === 'OK') setCnpjData(cnpjResult);
        } catch (cnpjError) {
          console.log('Falha ao buscar CNPJ:', cnpjError);
        }
      }
    } catch (err) {
      setError('Falha ao buscar dados. Por favor, tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (!whoisData && !cnpjData) return;

    let csvContent = "Tipo,Campo,Valor\n";

    // Adicionar dados WHOIS ao CSV
    if (whoisData) {
      csvContent += `WHOIS,Domínio,${whoisData.domain || domain}\n`;
      csvContent += `WHOIS,Proprietário,${whoisData.owner || 'N/A'}\n`;
      csvContent += `WHOIS,CNPJ,${whoisData.ownerid || 'N/A'}\n`;
      csvContent += `WHOIS,Responsável,${whoisData.responsible || 'N/A'}\n`;
      csvContent += `WHOIS,E-mail,${whoisData.eMail || 'N/A'}\n`;
      csvContent += `WHOIS,Data de Criação,${formatDate(whoisData.created) || 'N/A'}\n`;
      csvContent += `WHOIS,Data de Expiração,${formatDate(whoisData.expires) || 'N/A'}\n`;
    }

    // Adicionar dados CNPJ ao CSV
    if (cnpjData) {
      csvContent += `CNPJ,Nome,${cnpjData.nome || 'N/A'}\n`;
      csvContent += `CNPJ,Nome Fantasia,${cnpjData.fantasia || 'N/A'}\n`;
      csvContent += `CNPJ,CNPJ,${cnpjData.cnpj || 'N/A'}\n`;
      csvContent += `CNPJ,Situação,${cnpjData.situacao || 'N/A'}\n`;
      csvContent += `CNPJ,Porte,${cnpjData.porte || 'N/A'}\n`;
      csvContent += `CNPJ,Endereço,${cnpjData.logradouro || ''} ${cnpjData.numero || ''}\n`;
      csvContent += `CNPJ,Complemento,${cnpjData.complemento || 'N/A'}\n`;
      csvContent += `CNPJ,Bairro,${cnpjData.bairro || 'N/A'}\n`;
      csvContent += `CNPJ,Cidade,${cnpjData.municipio || 'N/A'}\n`;
      csvContent += `CNPJ,Estado,${cnpjData.uf || 'N/A'}\n`;
      csvContent += `CNPJ,CEP,${cnpjData.cep || 'N/A'}\n`;
      csvContent += `CNPJ,Telefone,${cnpjData.telefone || 'N/A'}\n`;
      csvContent += `CNPJ,E-mail,${cnpjData.email || 'N/A'}\n`;
      csvContent += `CNPJ,Data de Abertura,${cnpjData.abertura || 'N/A'}\n`;
      csvContent += `CNPJ,Capital Social,R$ ${parseFloat(cnpjData.capital_social || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n`;
      csvContent += `CNPJ,Natureza Jurídica,${cnpjData.natureza_juridica || 'N/A'}\n`;

      // Atividade Principal
      if (cnpjData.atividade_principal && cnpjData.atividade_principal.length > 0) {
        csvContent += `CNPJ,Atividade Principal,${cnpjData.atividade_principal[0].code} - ${cnpjData.atividade_principal[0].text}\n`;
      }

      // Atividades Secundárias
      if (cnpjData.atividades_secundarias && cnpjData.atividades_secundarias.length > 0) {
        cnpjData.atividades_secundarias.forEach((atividade, index) => {
          csvContent += `CNPJ,Atividade Secundária ${index + 1},${atividade.code} - ${atividade.text}\n`;
        });
      }

      // Sócios
      if (cnpjData.qsa && cnpjData.qsa.length > 0) {
        cnpjData.qsa.forEach((socio, index) => {
          csvContent += `SOCIO_${index + 1},Nome,${socio.nome || 'N/A'}\n`;
          csvContent += `SOCIO_${index + 1},Qualificação,${socio.qual || 'N/A'}\n`;
        });
      }
    }

    // Criar link de download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `prospector_${domain.replace(/\./g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    // Formatar datas do WHOIS
    if (dateStr.length === 8) { // Formato YYYYMMDD
      return `${dateStr.slice(6, 8)}/${dateStr.slice(4, 6)}/${dateStr.slice(0, 4)}`;
    }
    return dateStr;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div>
              <Image
                className="rounded-full"
                src={"/images/logo.png"}
                width={200}
                height={200}
                alt="Logo"
              />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Prospector de Domínios</h1>
          <p className="text-lg text-gray-600">
            Consulte informações WHOIS e dados de CNPJ para domínios brasileiros
          </p>
        </div>

        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <div className="flex">
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="exemplo.com.br"
              className="flex-grow px-4 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && fetchData()}
            />
            <button
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-r-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <FiLoader className="animate-spin mr-2" />
                  Buscando...
                </>
              ) : (
                <>
                  <FiSearch className="mr-2" />
                  Buscar
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded">
            <div className="flex">
              <div className="flex-shrink-0">
                <FiAlertCircle className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {(whoisData || cnpjData) && (
          <div className="bg-white shadow overflow-hidden rounded-lg mb-8">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Resultados para: {whoisData?.domain || domain}
              </h3>
              <button
                onClick={exportToCSV}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <FiDownload className="mr-2" />
                Exportar CSV
              </button>
            </div>

            <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
              <dl className="sm:divide-y sm:divide-gray-200">
                {/* Seção WHOIS */}
                {whoisData && (
                  <>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 bg-gray-50">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiGlobe className="mr-2" />
                        Informações WHOIS
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2"></dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiUser className="mr-2" />
                        Proprietário
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {whoisData.owner || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Responsável
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {whoisData.responsible || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiMail className="mr-2" />
                        E-mail
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {whoisData.eMail || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiCalendar className="mr-2" />
                        Data de Criação
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {formatDate(whoisData.created) || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiCalendar className="mr-2" />
                        Data de Expiração
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {formatDate(whoisData.expires) || 'N/A'}
                      </dd>
                    </div>
                  </>
                )}

                {/* Seção CNPJ */}
                {cnpjData && (
                  <>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 bg-gray-50">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiHome className="mr-2" />
                        Informações CNPJ
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2"></dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Razão Social
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.nome || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Nome Fantasia
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.fantasia || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        CNPJ
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.cnpj || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Situação
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.situacao || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Porte
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.porte || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiMapPin className="mr-2" />
                        Endereço
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {`${cnpjData.logradouro || ''} ${cnpjData.numero || ''}`.trim()}
                        {cnpjData.complemento && `, ${cnpjData.complemento}`}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Bairro
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.bairro || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Cidade/Estado
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {`${cnpjData.municipio || ''}${cnpjData.uf ? `/${cnpjData.uf}` : ''}`}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        CEP
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.cep || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiPhone className="mr-2" />
                        Telefone
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.telefone || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiMail className="mr-2" />
                        E-mail
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.email || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiCalendar className="mr-2" />
                        Data de Abertura
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.abertura || 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <FiDollarSign className="mr-2" />
                        Capital Social
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.capital_social ? `R$ ${parseFloat(cnpjData.capital_social).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'N/A'}
                      </dd>
                    </div>
                    <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                      <dt className="text-sm font-medium text-gray-500">
                        Natureza Jurídica
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {cnpjData.natureza_juridica || 'N/A'}
                      </dd>
                    </div>

                    {/* Atividade Principal */}
                    {cnpjData.atividade_principal && cnpjData.atividade_principal.length > 0 && (
                      <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 flex items-center">
                          <FiActivity className="mr-2" />
                          Atividade Principal
                        </dt>
                        <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                          {`${cnpjData.atividade_principal[0].code} - ${cnpjData.atividade_principal[0].text}`}
                        </dd>
                      </div>
                    )}

                    {/* Atividades Secundárias */}
                    {cnpjData.atividades_secundarias && cnpjData.atividades_secundarias.length > 0 && (
                      <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500">
                          Atividades Secundárias
                        </dt>
                        <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                          <ul className="list-disc pl-5">
                            {cnpjData.atividades_secundarias.map((atividade, index) => (
                              <li key={index}>{`${atividade.code} - ${atividade.text}`}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    )}

                    {/* Sócios */}
                    {cnpjData.qsa && cnpjData.qsa.length > 0 && (
                      <>
                        <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 bg-gray-50">
                          <dt className="text-sm font-medium text-gray-500 flex items-center">
                            <FiUsers className="mr-2" />
                            Sócios
                          </dt>
                          <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2"></dd>
                        </div>
                        {cnpjData.qsa.map((socio, index) => (
                          <div key={index} className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">
                              Sócio {index + 1}
                            </dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                              <div className="mb-1"><strong>Nome:</strong> {socio.nome || 'N/A'}</div>
                              <div><strong>Qualificação:</strong> {socio.qual || 'N/A'}</div>
                            </dd>
                          </div>
                        ))}
                      </>
                    )}
                  </>
                )}
              </dl>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}