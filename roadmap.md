# Bot compatibility
- [x] Normalize username/ign and validate numeric payment amounts.
- [x] Require exact environment-backed Bearer authorization for verification and deposits.
- [x] Test verification through the login UI and database (simulated bot payment).
- [x] Accept bot deposits without a business amount cap while keeping login codes at 100–999.
- [x] Verify Wallet Check Status refreshes the real balance and closes the modal.
- [x] Accept k/m shorthand in Deposit and Withdraw amount fields.
- [x] Save and publish the completed wallet changes.

# Coinflip and number formatting
- [ ] Add compact k/m/B formatting to the navbar and Wallet balances.
- [ ] Install the supplied Coinflip modal and open it from the Games page.
- [ ] Settle Coinflip wagers atomically with secure player sessions and record live bets.
- [ ] Test Coinflip wins, losses, insufficient balances, and the browser flow.