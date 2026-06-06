const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Contract = require('../models/Contract');
const PaymentPlan = require('../models/PaymentPlan');

const toIdString = (id) => {
  if (!id) return '';
  if (id instanceof mongoose.Types.ObjectId) return id.toString();
  if (typeof id === 'string') return id;
  return String(id);
};

router.get('/', async (req, res) => {
  try {
    const { keyword, role } = req.query;

    const allContracts = await Contract.find({}).lean();
    const paymentPlans = await PaymentPlan.find({}).lean();

    const paymentMap = {};
    paymentPlans.forEach(plan => {
      const cid = toIdString(plan.contractId);
      if (!paymentMap[cid]) {
        paymentMap[cid] = { paid: 0, pending: 0, overdue: 0 };
      }
      if (plan.status === '已付款') {
        paymentMap[cid].paid += Number(plan.paidAmount || 0);
      } else if (plan.status === '已逾期') {
        paymentMap[cid].overdue += Number(plan.amount || 0);
      } else {
        paymentMap[cid].pending += Number(plan.amount || 0);
      }
    });

    const partyMap = {};

    allContracts.forEach(contract => {
      const cid = toIdString(contract._id);
      const paymentInfo = paymentMap[cid] || { paid: 0, pending: 0, overdue: 0 };

      ['partyA', 'partyB'].forEach(roleKey => {
        const party = contract[roleKey];
        if (!party || !party.name) return;

        const partyName = party.name;
        if (!partyMap[partyName]) {
          partyMap[partyName] = {
            name: partyName,
            contact: party.contact || '',
            address: party.address || '',
            totalAmount: 0,
            paidAmount: 0,
            pendingAmount: 0,
            overdueAmount: 0,
            contractCount: 0,
            asPartyA: 0,
            asPartyB: 0,
            contracts: [],
            lastContractDate: null,
            lastContractStatus: ''
          };
        }

        const entry = partyMap[partyName];
        entry.totalAmount += Number(contract.amount || 0);
        entry.paidAmount += paymentInfo.paid;
        entry.pendingAmount += paymentInfo.pending;
        entry.overdueAmount += paymentInfo.overdue;
        entry.contractCount++;

        if (roleKey === 'partyA') entry.asPartyA++;
        else entry.asPartyB++;

        entry.contracts.push({
          _id: contract._id,
          contractNo: contract.contractNo,
          name: contract.name,
          type: contract.type,
          amount: Number(contract.amount || 0),
          paidAmount: paymentInfo.paid,
          pendingAmount: paymentInfo.pending,
          overdueAmount: paymentInfo.overdue,
          signDate: contract.signDate,
          status: contract.status,
          role: roleKey === 'partyA' ? '甲方' : '乙方',
          executedAmount: Number(contract.executedAmount || 0)
        });

        if (!entry.lastContractDate || new Date(contract.signDate) > new Date(entry.lastContractDate)) {
          entry.lastContractDate = contract.signDate;
          entry.lastContractStatus = contract.status;
        }
      });
    });

    let result = Object.values(partyMap);

    if (keyword) {
      const kw = keyword.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(kw) ||
        (p.contact && p.contact.toLowerCase().includes(kw))
      );
    }

    if (role === 'partyA') {
      result = result.filter(p => p.asPartyA > 0);
    } else if (role === 'partyB') {
      result = result.filter(p => p.asPartyB > 0);
    }

    result.sort((a, b) => b.totalAmount - a.totalAmount);

    result.forEach(item => {
      item.contracts.sort((a, b) => new Date(b.signDate) - new Date(a.signDate));
    });

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:partyName', async (req, res) => {
  try {
    const { partyName } = req.params;
    const decodedName = decodeURIComponent(partyName);

    const contracts = await Contract.find({
      $or: [
        { 'partyA.name': decodedName },
        { 'partyB.name': decodedName }
      ]
    }).lean().sort({ signDate: -1 });

    if (contracts.length === 0) {
      return res.status(404).json({ success: false, message: '未找到该往来单位' });
    }

    const contractIds = contracts.map(c => c._id);
    const paymentPlans = await PaymentPlan.find({ contractId: { $in: contractIds } }).lean();

    const paymentMap = {};
    paymentPlans.forEach(plan => {
      const cid = toIdString(plan.contractId);
      if (!paymentMap[cid]) {
        paymentMap[cid] = [];
      }
      paymentMap[cid].push(plan);
    });

    let contact = '';
    let address = '';
    let asPartyA = 0;
    let asPartyB = 0;
    let totalAmount = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let totalOverdue = 0;

    const detailedContracts = contracts.map(contract => {
      const cid = toIdString(contract._id);
      const isPartyA = contract.partyA.name === decodedName;
      const isPartyB = contract.partyB.name === decodedName;

      if (isPartyA) {
        asPartyA++;
        if (!contact && contract.partyA.contact) contact = contract.partyA.contact;
        if (!address && contract.partyA.address) address = contract.partyA.address;
      }
      if (isPartyB) {
        asPartyB++;
        if (!contact && contract.partyB.contact) contact = contract.partyB.contact;
        if (!address && contract.partyB.address) address = contract.partyB.address;
      }

      const plans = paymentMap[cid] || [];
      const paidAmount = plans
        .filter(p => p.status === '已付款')
        .reduce((s, p) => s + Number(p.paidAmount || 0), 0);
      const pendingAmount = plans
        .filter(p => p.status === '待付款')
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      const overdueAmount = plans
        .filter(p => p.status === '已逾期')
        .reduce((s, p) => s + Number(p.amount || 0), 0);

      totalAmount += Number(contract.amount || 0);
      totalPaid += paidAmount;
      totalPending += pendingAmount;
      totalOverdue += overdueAmount;

      return {
        _id: contract._id,
        contractNo: contract.contractNo,
        name: contract.name,
        type: contract.type,
        amount: Number(contract.amount || 0),
        signDate: contract.signDate,
        effectiveDate: contract.effectiveDate,
        expiryDate: contract.expiryDate,
        status: contract.status,
        role: isPartyA ? '甲方' : '乙方',
        counterparty: isPartyA ? contract.partyB.name : contract.partyA.name,
        executedAmount: Number(contract.executedAmount || 0),
        executionPercent: contract.executionPercent || (contract.amount > 0 ? Math.round((contract.executedAmount / contract.amount) * 1000) / 10 : 0),
        paidAmount,
        pendingAmount,
        overdueAmount,
        paymentPlans: plans
      };
    });

    const timeline = [];
    contracts.forEach(contract => {
      const cid = toIdString(contract._id);
      const role = contract.partyA.name === decodedName ? '甲方' : '乙方';
      timeline.push({
        id: `contract-${cid}`,
        date: contract.signDate,
        type: 'contract',
        title: `签订合同：${contract.name}`,
        description: `合同编号 ${contract.contractNo}，金额 ¥${Number(contract.amount || 0).toLocaleString()}，${contract.partyA.name} 与 ${contract.partyB.name}`,
        contractId: contract._id,
        status: contract.status,
        role
      });

      const plans = paymentMap[cid] || [];
      plans.forEach(plan => {
        if (plan.status === '已付款' && plan.paidDate) {
          timeline.push({
            id: `payment-${toIdString(plan._id)}`,
            date: plan.paidDate,
            type: 'payment',
            title: `收款完成：${plan.nodeName}`,
            description: `合同 ${contract.contractNo} - ${plan.nodeName}，实际收款 ¥${Number(plan.paidAmount || 0).toLocaleString()}`,
            contractId: contract._id,
            amount: Number(plan.paidAmount || 0)
          });
        }
      });
    });

    timeline.sort((a, b) => new Date(b.date) - new Date(a.date));

    const lastContract = contracts[0];

    res.json({
      success: true,
      data: {
        name: decodedName,
        contact,
        address,
        asPartyA,
        asPartyB,
        totalAmount,
        totalPaid,
        totalPending,
        totalOverdue,
        contractCount: contracts.length,
        lastContractDate: lastContract?.signDate,
        lastContractStatus: lastContract?.status,
        lastContractId: lastContract?._id,
        contracts: detailedContracts,
        timeline
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
