  function isChristmasShimmerDate(date = new Date()) {
    const month = date.getMonth();
    const day = date.getDate();
    return (month === 11 && day >= 18) || (month === 0 && day === 1);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { isChristmasShimmerDate };
  }
