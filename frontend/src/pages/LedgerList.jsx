import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Building2, ArrowRight, FileText, DollarSign, Clock, AlertCircle } from 'lucide-react'
import { useContracts } from '../context/ContractContext'
import moment from 'moment'

export default function LedgerList() {
  const { ledgers, loading, fetchLedgers } = useContracts()
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => {
    fetchLedgers()
  }, [fetchLedgers])

  const handleSearch = () => {
    const filters = {}
    if (keyword) filters.keyword = keyword
    if (roleFilter) filters.role = roleFilter
    fetchLedgers(filters)
  }

  const getStatusStyle = (status) => {
    switch (status) {
      case '执行中': return 'bg-primary-100 text-primary-700'
      case '已到期': return 'bg-danger-100 text-danger-700'
      case '已终止': return 'bg-gray-100 text-gray-600'
      case '已归档': return 'bg-success-100 text-success-700'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">往来台账</h1>
        <div className="text-sm text-gray-500">共 {ledgers.length} 个往来单位</div>
      </div>

      <div className="card">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[240px]">
            <label className="form-label">搜索往来单位</label>
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="form-input pl-10"
                placeholder="输入单位名称或联系人"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
          </div>
          <div>
            <label className="form-label">角色筛选</label>
            <select
              className="form-input"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">全部</option>
              <option value="partyA">仅甲方</option>
              <option value="partyB">仅乙方（供应商/客户）</option>
            </select>
          </div>
          <button onClick={handleSearch} className="btn-primary">
            <Search size={16} />
            搜索
          </button>
          {(keyword || roleFilter) && (
            <button
              onClick={() => { setKeyword(''); setRoleFilter(''); fetchLedgers() }}
              className="btn-secondary"
            >
              重置
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : ledgers.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          暂无往来单位数据
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ledgers.map((party) => (
            <Link
              key={party.name}
              to={`/ledgers/${encodeURIComponent(party.name)}`}
              className="card hover:shadow-md transition-all group block"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 size={20} className="text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors truncate">
                        {party.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                        {party.asPartyA > 0 && <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded">甲方 × {party.asPartyA}</span>}
                        {party.asPartyB > 0 && <span className="bg-purple-50 text-purple-600 px-2 py-0.5 rounded">乙方 × {party.asPartyB}</span>}
                      </div>
                    </div>
                  </div>

                  {party.contact && (
                    <div className="mt-3 text-sm text-gray-500 flex items-center gap-2">
                      <span>联系人：{party.contact}</span>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <FileText size={12} />
                        合同数
                      </div>
                      <div className="text-lg font-bold text-gray-800 mt-1">{party.contractCount}</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <DollarSign size={12} />
                        累计签约
                      </div>
                      <div className="text-lg font-bold text-primary-600 mt-1">
                        ¥{(party.totalAmount || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Clock size={12} />
                        待付款
                      </div>
                      <div className={`text-lg font-bold mt-1 ${party.pendingAmount > 0 ? 'text-warning-600' : 'text-gray-400'}`}>
                        ¥{(party.pendingAmount || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>
                        已付: <span className="text-success-600 font-medium">¥{(party.paidAmount || 0).toLocaleString()}</span>
                      </span>
                      {party.overdueAmount > 0 && (
                        <span className="flex items-center gap-1 text-danger-600">
                          <AlertCircle size={12} />
                          逾期: ¥{party.overdueAmount.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {party.lastContractDate && (
                    <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                      <span className="text-gray-500">
                        最近合作：{moment(party.lastContractDate).format('YYYY-MM-DD')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full ${getStatusStyle(party.lastContractStatus)}`}>
                        {party.lastContractStatus}
                      </span>
                    </div>
                  )}
                </div>

                <ArrowRight size={20} className="text-gray-300 group-hover:text-primary-500 transition-colors flex-shrink-0 mt-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
