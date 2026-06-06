import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Building2, Phone, MapPin, FileText, DollarSign,
  Clock, AlertCircle, Calendar, CheckCircle2, History, Eye
} from 'lucide-react'
import { useContracts } from '../context/ContractContext'
import ProgressBar from '../components/ProgressBar'
import moment from 'moment'

export default function LedgerDetail() {
  const { partyName } = useParams()
  const navigate = useNavigate()
  const { fetchLedgerDetail, loading } = useContracts()
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    if (partyName) {
      const decoded = decodeURIComponent(partyName)
      fetchLedgerDetail(decoded).then(data => {
        if (data) setDetail(data)
      })
    }
  }, [partyName, fetchLedgerDetail])

  const getStatusStyle = (status) => {
    switch (status) {
      case '执行中': return 'bg-primary-100 text-primary-700'
      case '已到期': return 'bg-danger-100 text-danger-700'
      case '已终止': return 'bg-gray-100 text-gray-600'
      case '已归档': return 'bg-success-100 text-success-700'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  const getTimelineIcon = (type) => {
    if (type === 'contract') return <FileText size={16} className="text-primary-600" />
    if (type === 'payment') return <CheckCircle2 size={16} className="text-success-600" />
    return <History size={16} className="text-gray-500" />
  }

  const getTimelineColor = (type) => {
    if (type === 'contract') return 'bg-primary-500'
    if (type === 'payment') return 'bg-success-500'
    return 'bg-gray-400'
  }

  if (loading && !detail) {
    return <div className="text-center py-12 text-gray-400">加载中...</div>
  }

  if (!detail) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500 mb-4">未找到该往来单位数据</p>
        <button onClick={() => navigate('/ledgers')} className="btn-secondary">
          <ArrowLeft size={16} />
          返回列表
        </button>
      </div>
    )
  }

  const completionRate = detail.totalAmount > 0
    ? Math.round((detail.totalPaid / detail.totalAmount) * 1000) / 10
    : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/ledgers')} className="p-2 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold">{detail.name}</h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
            {detail.asPartyA > 0 && <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded">甲方 × {detail.asPartyA}</span>}
            {detail.asPartyB > 0 && <span className="bg-purple-50 text-purple-600 px-2 py-0.5 rounded">乙方 × {detail.asPartyB}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Building2 size={20} className="text-primary-600" />
            </div>
            <div>
              <div className="text-2xl font-bold">{detail.contractCount}</div>
              <div className="text-xs text-gray-500">合同总数</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <DollarSign size={20} className="text-primary-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-primary-600">¥{detail.totalAmount.toLocaleString()}</div>
              <div className="text-xs text-gray-500">累计签约金额</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-success-100 rounded-lg flex items-center justify-center">
              <CheckCircle2 size={20} className="text-success-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-success-600">¥{detail.totalPaid.toLocaleString()}</div>
              <div className="text-xs text-gray-500">已付款</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${detail.totalPending > 0 || detail.totalOverdue > 0 ? 'bg-warning-100' : 'bg-gray-100'}`}>
              <Clock size={20} className={detail.totalPending > 0 || detail.totalOverdue > 0 ? 'text-warning-600' : 'text-gray-400'} />
            </div>
            <div>
              <div className={`text-2xl font-bold ${detail.totalOverdue > 0 ? 'text-danger-600' : detail.totalPending > 0 ? 'text-warning-600' : 'text-gray-400'}`}>
                ¥{(detail.totalPending + detail.totalOverdue).toLocaleString()}
              </div>
              <div className="text-xs text-gray-500">
                待付 ¥{detail.totalPending.toLocaleString()}
                {detail.totalOverdue > 0 && <span className="text-danger-600 ml-1">逾期 ¥{detail.totalOverdue.toLocaleString()}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">整体执行进度</h3>
          <span className="text-sm font-bold text-primary-600">{completionRate}%</span>
        </div>
        <ProgressBar percent={completionRate} />
        <div className="mt-3 grid grid-cols-3 gap-4 text-center text-xs text-gray-500">
          <div>
            签约金额
            <div className="text-base font-semibold text-gray-800 mt-1">¥{detail.totalAmount.toLocaleString()}</div>
          </div>
          <div>
            已付款
            <div className="text-base font-semibold text-success-600 mt-1">¥{detail.totalPaid.toLocaleString()}</div>
          </div>
          <div>
            未付款
            <div className="text-base font-semibold text-warning-600 mt-1">¥{(detail.totalPending + detail.totalOverdue).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {(detail.contact || detail.address || detail.lastContractDate) && (
        <div className="card">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">基本信息</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            {detail.contact && (
              <div className="flex items-center gap-2 text-gray-600">
                <Phone size={16} className="text-gray-400" />
                联系人：{detail.contact}
              </div>
            )}
            {detail.address && (
              <div className="flex items-center gap-2 text-gray-600">
                <MapPin size={16} className="text-gray-400" />
                地址：{detail.address}
              </div>
            )}
            {detail.lastContractDate && (
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar size={16} className="text-gray-400" />
                最近合作：{moment(detail.lastContractDate).format('YYYY-MM-DD')}
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${getStatusStyle(detail.lastContractStatus)}`}>
                  {detail.lastContractStatus}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <FileText size={16} />
              关联合同 ({detail.contracts.length})
            </h3>
            <div className="space-y-3">
              {detail.contracts.map((contract) => (
                <div key={contract._id} className="border border-gray-100 rounded-xl p-4 hover:border-primary-200 hover:bg-primary-50/30 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link to={`/contracts/${contract._id}`} className="font-semibold text-gray-900 hover:text-primary-600">
                          {contract.name}
                        </Link>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusStyle(contract.status)}`}>
                          {contract.status}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                          {contract.type}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                          {contract.role}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-gray-500 grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div>编号: {contract.contractNo}</div>
                        <div>对方: {contract.counterparty}</div>
                        <div>签订: {moment(contract.signDate).format('YYYY-MM-DD')}</div>
                        <div>到期: {moment(contract.expiryDate).format('YYYY-MM-DD')}</div>
                      </div>
                      <div className="mt-3 grid grid-cols-4 gap-3 text-xs">
                        <div>
                          <div className="text-gray-500">合同金额</div>
                          <div className="font-semibold text-gray-800 mt-0.5">¥{contract.amount.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">已付</div>
                          <div className="font-semibold text-success-600 mt-0.5">¥{contract.paidAmount.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">待付</div>
                          <div className="font-semibold text-warning-600 mt-0.5">
                            ¥{(contract.pendingAmount + contract.overdueAmount).toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">执行率</div>
                          <div className="font-semibold text-primary-600 mt-0.5">{contract.executionPercent}%</div>
                        </div>
                      </div>
                      <div className="mt-2">
                        <ProgressBar percent={contract.executionPercent || 0} size="sm" />
                      </div>
                      {contract.overdueAmount > 0 && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-danger-600">
                          <AlertCircle size={12} />
                          逾期金额 ¥{contract.overdueAmount.toLocaleString()}
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/contracts/${contract._id}`}
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-white rounded-lg"
                    >
                      <Eye size={16} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <History size={16} />
              合作时间线
            </h3>
            {detail.timeline.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-6">暂无历史记录</div>
            ) : (
              <div className="relative">
                <div className="absolute left-[15px] top-2 bottom-2 w-px bg-gray-200" />
                <div className="space-y-5">
                  {detail.timeline.map((item) => (
                    <div key={item.id} className="relative pl-10">
                      <div className={`absolute left-[7px] top-1 w-[18px] h-[18px] rounded-full ${getTimelineColor(item.type)} ring-4 ring-white flex items-center justify-center`}>
                        {getTimelineIcon(item.type)}
                      </div>
                      <div className="text-xs text-gray-400 mb-1">
                        {moment(item.date).format('YYYY-MM-DD')}
                      </div>
                      <div className="text-sm font-medium text-gray-800">{item.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{item.description}</div>
                      {item.contractId && (
                        <Link
                          to={`/contracts/${item.contractId}`}
                          className="text-xs text-primary-600 hover:underline mt-1 inline-flex items-center gap-1"
                        >
                          查看合同 <Eye size={10} />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {detail.lastContractId && (
            <div className="card">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">最近合同状态</h3>
              {(() => {
                const lastContract = detail.contracts[0]
                if (!lastContract) return null
                return (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusStyle(lastContract.status)}`}>
                        {lastContract.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {moment(lastContract.signDate).format('YYYY-MM-DD')}
                      </span>
                    </div>
                    <Link to={`/contracts/${lastContract._id}`} className="block text-sm font-medium text-gray-900 hover:text-primary-600">
                      {lastContract.name}
                    </Link>
                    <div className="mt-2 text-xs text-gray-500">
                      {lastContract.role} · 金额 ¥{lastContract.amount.toLocaleString()}
                    </div>
                    <div className="mt-3">
                      <ProgressBar percent={lastContract.executionPercent || 0} size="sm" />
                    </div>
                  </div>
                )
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
